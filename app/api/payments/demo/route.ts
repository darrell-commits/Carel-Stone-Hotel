import { NextResponse } from "next/server";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";
import type { ResultSetHeader } from "mysql2";

export async function POST(request: Request) {
  const auth = await apiUser(["user"]);
  if (auth.response) return auth.response;
  if ((process.env.PAYMENT_MODE || "offline") !== "offline") return NextResponse.json({ error: "Simulasi pembayaran hanya aktif dalam mode offline." }, { status: 403 });
  const body = await request.json().catch(() => null) as { orderId?: unknown } | null;
  if (!body || typeof body.orderId !== "string" || body.orderId.length > 100) return NextResponse.json({ error: "Data simulasi pembayaran tidak valid." }, { status: 400 });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<(import("mysql2").RowDataPacket & { payment_id: number; reservation_id: number; payment_status: string; reservation_status: string; hold_active: number })[]>(
      `SELECT p.id AS payment_id, p.reservation_id, p.status AS payment_status, b.status AS reservation_status,
              (b.created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)) AS hold_active
       FROM payments p JOIN reservations b ON b.id=p.reservation_id
       WHERE p.provider_order_id=? AND p.provider='offline_demo' AND b.user_id=? FOR UPDATE`,
      [body.orderId, auth.user!.id],
    );
    const payment = rows[0];
    if (!payment || payment.payment_status !== "pending" || payment.reservation_status !== "pending_payment") {
      await connection.rollback();
      return NextResponse.json({ error: "Simulasi pembayaran tidak ditemukan atau sudah diproses." }, { status: 404 });
    }
    if (!payment.hold_active) {
      await connection.execute("UPDATE reservations SET status='expired' WHERE id=? AND status='pending_payment'", [payment.reservation_id]);
      await connection.execute("UPDATE payments SET status='expired' WHERE id=? AND status='pending'", [payment.payment_id]);
      await connection.commit();
      return NextResponse.json({ error: "Batas waktu reservasi berakhir. Silakan buat reservasi baru." }, { status: 409 });
    }
    await connection.execute<ResultSetHeader>("UPDATE payments SET status='paid', paid_at=NOW() WHERE id=?", [payment.payment_id]);
    await connection.execute<ResultSetHeader>(
      "UPDATE reservations SET status='confirmed' WHERE id=? AND status='pending_payment'",
      [payment.reservation_id],
    );
    await connection.commit();
    return NextResponse.json({ ok: true, mode: "offline_demo", message: "Hanya simulasi. Tidak ada pembayaran sungguhan." });
  } catch (error) {
    await connection.rollback();
    console.error("Demo payment completion failed:", error);
    return NextResponse.json({ error: "Simulasi pembayaran tidak dapat diselesaikan." }, { status: 500 });
  } finally {
    connection.release();
  }
}
