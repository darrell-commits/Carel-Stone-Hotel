import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { getMidtransSignatureConfig } from "@/lib/midtrans";

type MidtransNotification = {
  order_id?: string; status_code?: string; gross_amount?: string; signature_key?: string;
  transaction_status?: string; fraud_status?: string; transaction_id?: string; payment_type?: string;
};

type PaymentStatus = "paid" | "failed" | "expired" | "pending" | "refunded";

function paymentStatus(notification: MidtransNotification): PaymentStatus | null {
  switch (notification.transaction_status) {
    case "settlement":
      return "paid";
    case "capture":
      return notification.fraud_status === "accept" ? "paid" : notification.fraud_status === "deny" ? "failed" : "pending";
    case "pending":
    case "authorize":
    case "challenge":
      return "pending";
    case "deny":
    case "cancel":
    case "failure":
      return "failed";
    case "expire":
      return "expired";
    case "refund":
    case "partial_refund":
      return "refunded";
    default:
      return null;
  }
}

export async function POST(request: Request) {
  const configResult = getMidtransSignatureConfig();
  if (!configResult.ok) return NextResponse.json({ error: configResult.error }, { status: 503 });
  const { signatureSecret } = configResult;
  const notification = await request.json().catch(() => null) as MidtransNotification | null;
  if (
    !notification?.order_id || notification.order_id.length > 100 ||
    !notification.status_code || !/^\d+$/.test(notification.status_code) ||
    !notification.gross_amount || !/^\d+(?:\.\d{1,2})?$/.test(notification.gross_amount) ||
    !notification.signature_key || !/^[\da-f]{128}$/i.test(notification.signature_key)
  ) {
    return NextResponse.json({ error: "Notifikasi tidak valid." }, { status: 400 });
  }
  const expected = createHash("sha512")
    .update(`${notification.order_id}${notification.status_code}${notification.gross_amount}${signatureSecret}`)
    .digest("hex");
  const received = Buffer.from(notification.signature_key, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  if (received.length !== expectedBuffer.length || !timingSafeEqual(received, expectedBuffer)) {
    return NextResponse.json({ error: "Tanda tangan notifikasi tidak valid." }, { status: 401 });
  }
  const nextStatus = paymentStatus(notification);
  if (!nextStatus) {
    console.warn("Unsupported Midtrans transaction status ignored:", notification.transaction_status);
    return NextResponse.json({ ok: true, ignored: true });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<(RowDataPacket & {
      id: number; reservation_id: number; amount: number; status: string;
    })[]>(
      "SELECT id, reservation_id, amount, status FROM payments WHERE provider_order_id=? AND provider='midtrans' FOR UPDATE",
      [notification.order_id],
    );
    const payment = rows[0];
    if (!payment) {
      await connection.rollback();
      return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    }
    if (Number(notification.gross_amount).toFixed(2) !== Number(payment.amount).toFixed(2)) {
      await connection.rollback();
      return NextResponse.json({ error: "Nominal pembayaran tidak sesuai dengan pesanan." }, { status: 400 });
    }
    if (payment.status === "refunded" || (payment.status === "paid" && nextStatus !== "refunded")) {
      await connection.commit();
      return NextResponse.json({ ok: true });
    }
    if ((payment.status === "failed" || payment.status === "expired") && nextStatus === "pending") {
      await connection.commit();
      return NextResponse.json({ ok: true });
    }

    const [reservationRows] = await connection.execute<(RowDataPacket & { status: string; hold_active: number })[]>(
      `SELECT status, (created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)) AS hold_active
       FROM reservations WHERE id=? FOR UPDATE`,
      [payment.reservation_id],
    );
    const reservation = reservationRows[0];
    if (!reservation) {
      await connection.rollback();
      return NextResponse.json({ error: "Reservasi untuk pembayaran ini tidak ditemukan." }, { status: 404 });
    }

    await connection.execute<ResultSetHeader>(
      `UPDATE payments
       SET status=?, transaction_id=?, payment_type=?, paid_at=IF(?='paid', COALESCE(paid_at, NOW()), paid_at), raw_notification=?
       WHERE id=?`,
      [nextStatus, notification.transaction_id ?? null, notification.payment_type ?? null, nextStatus, JSON.stringify(notification), payment.id],
    );
    if (nextStatus === "paid" && reservation.status === "pending_payment") {
      await connection.execute<ResultSetHeader>(
        "UPDATE reservations SET status=? WHERE id=? AND status='pending_payment'",
        [reservation.hold_active ? "confirmed" : "expired", payment.reservation_id],
      );
      if (!reservation.hold_active) {
        console.warn("A late Midtrans settlement arrived after the reservation hold expired:", {
          reservationId: payment.reservation_id,
        });
      }
    } else if ((nextStatus === "failed" || nextStatus === "expired") && reservation.status === "pending_payment" && !reservation.hold_active) {
      await connection.execute<ResultSetHeader>(
        "UPDATE reservations SET status='expired' WHERE id=? AND status='pending_payment'",
        [payment.reservation_id],
      );
    } else if (nextStatus === "paid" && reservation.status !== "confirmed") {
      console.warn("A late Midtrans payment needs reservation review:", {
        reservationId: payment.reservation_id,
        reservationStatus: reservation.status,
      });
    }
    await connection.commit();
    return NextResponse.json({ ok: true });
  } catch (error) {
    await connection.rollback();
    console.error("Midtrans notification processing failed:", error);
    return NextResponse.json({ error: "Notifikasi pembayaran tidak dapat diproses." }, { status: 500 });
  } finally {
    connection.release();
  }
}
