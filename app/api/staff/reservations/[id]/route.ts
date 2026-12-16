import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";

const paymentMethods = ["cash", "card", "bank_transfer", "other"] as const;
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("check_in"), identityVerified: z.literal(true) }),
  z.object({ action: z.literal("check_out") }),
  z.object({ action: z.literal("service") }),
  z.object({ action: z.literal("service_complete") }),
  z.object({
    action: z.literal("collect_payment"),
    amount: z.number().finite().positive().max(1_000_000_000),
    method: z.enum(paymentMethods),
  }),
]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await apiUser(["admin", "staff"]);
  if (auth.response) return auth.response;
  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!/^\d+$/.test(id) || !parsed.success) {
    return NextResponse.json({ error: "Tindakan reservasi tidak valid." }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<
      (RowDataPacket & { status: string; room_id: number; total_amount: number | string; service_status: string | null; can_check_in: number })[]
    >(
      `SELECT status, room_id, total_amount, service_status,
              (check_in <= CURDATE() AND check_out > CURDATE()) AS can_check_in
       FROM reservations WHERE id=? FOR UPDATE`,
      [id],
    );
    const reservation = rows[0];
    if (!reservation) {
      await connection.rollback();
      return NextResponse.json({ error: "Reservasi tidak ditemukan." }, { status: 404 });
    }

    const [paymentRows] = await connection.execute<(RowDataPacket & { paid: number | string })[]>(
      "SELECT COALESCE(SUM(amount),0) AS paid FROM payments WHERE reservation_id=? AND status='paid'",
      [id],
    );
    const paid = Number(paymentRows[0]?.paid || 0);
    const total = Number(reservation.total_amount);

    if (parsed.data.action === "check_in" && reservation.status === "confirmed") {
      const [roomRows] = await connection.execute<
        (RowDataPacket & { status: string; housekeeping_status: string })[]
      >("SELECT status, housekeeping_status FROM rooms WHERE id=? FOR UPDATE", [reservation.room_id]);
      if (paid < total || !reservation.can_check_in || roomRows[0]?.status !== "available" || roomRows[0]?.housekeeping_status !== "ready") {
        await connection.rollback();
        return NextResponse.json({ error: "Periksa tanggal menginap, pelunasan tagihan, dan kesiapan kamar sebelum check-in." }, { status: 409 });
      }
      await connection.execute<ResultSetHeader>(
        `UPDATE reservations SET status='checked_in', identity_verified_at=NOW(), identity_verified_by=?,
         checked_in_at=NOW(), checked_in_by=? WHERE id=?`,
        [auth.user!.id, auth.user!.id, id],
      );
      await connection.execute("UPDATE rooms SET housekeeping_status='occupied' WHERE id=?", [reservation.room_id]);
    } else if (parsed.data.action === "check_out" && reservation.status === "checked_in") {
      if (paid < total) {
        await connection.rollback();
        return NextResponse.json({ error: `Tagihan belum lunas. Sisa tagihan ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(total - paid)} harus dibayar sebelum check-out.` }, { status: 409 });
      }
      await connection.execute<ResultSetHeader>(
        "UPDATE reservations SET status='checked_out', checked_out_at=NOW(), checked_out_by=? WHERE id=?",
        [auth.user!.id, id],
      );
      await connection.execute("UPDATE rooms SET housekeeping_status='needs_cleaning' WHERE id=?", [reservation.room_id]);
    } else if (parsed.data.action === "collect_payment" && ["pending_payment", "confirmed", "checked_in"].includes(reservation.status)) {
      const due = Math.max(0, total - paid);
      if (parsed.data.amount > due) {
        await connection.rollback();
        return NextResponse.json({ error: "Jumlah pembayaran melebihi sisa tagihan." }, { status: 400 });
      }
      await connection.execute<ResultSetHeader>(
        `INSERT INTO payments (reservation_id, provider, provider_order_id, amount, status, payment_type, paid_at)
         VALUES (?, 'front_desk', ?, ?, 'paid', ?, NOW())`,
        [id, `FD-${id}-${randomUUID().slice(0, 8)}`, parsed.data.amount, parsed.data.method],
      );
      if (reservation.status === "pending_payment" && paid + parsed.data.amount >= total) {
        await connection.execute("UPDATE reservations SET status='confirmed' WHERE id=? AND status='pending_payment'", [id]);
      }
    } else if (parsed.data.action === "service" && ["confirmed", "checked_in"].includes(reservation.status)) {
      await connection.execute<ResultSetHeader>(
        "UPDATE reservations SET service_status='Service requested' WHERE id=?",
        [id],
      );
    } else if (parsed.data.action === "service_complete" && reservation.service_status === "Service requested" && ["confirmed", "checked_in"].includes(reservation.status)) {
      await connection.execute<ResultSetHeader>(
        "UPDATE reservations SET service_status='Completed' WHERE id=?",
        [id],
      );
    } else {
      await connection.rollback();
      return NextResponse.json({ error: "Tindakan ini tidak sesuai dengan status reservasi saat ini." }, { status: 409 });
    }

    await connection.commit();
    return NextResponse.json({ ok: true });
  } catch (error) {
    await connection.rollback();
    console.error("Front desk reservation operation failed:", error);
    return NextResponse.json({ error: "Tidak dapat memproses tindakan reservasi." }, { status: 500 });
  } finally {
    connection.release();
  }
}
