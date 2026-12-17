import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";
import { getMidtransConfig, midtransErrorMessage } from "@/lib/midtrans";
import { reservationStatusLabel } from "@/lib/labels";

type SnapResponse = { token?: string; redirect_url?: string };

function trustedRedirectUrl(value: string, isProduction: boolean) {
  try {
    const url = new URL(value);
    const expectedHost = isProduction ? "app.midtrans.com" : "app.sandbox.midtrans.com";
    return url.protocol === "https:" && url.hostname === expectedHost ? url.toString() : null;
  } catch {
    return null;
  }
}

async function markPaymentFailed(orderId: string) {
  try {
    await pool.execute("UPDATE payments SET status='failed' WHERE provider_order_id=? AND status='pending'", [orderId]);
  } catch (error) {
    console.error("Could not mark the failed payment:", error);
  }
}

export async function POST(request: Request) {
  const auth = await apiUser(["user"]);
  if (auth.response) return auth.response;
  const body = await request.json().catch(() => null) as { reservationId?: unknown } | null;
  if (!body || !Number.isSafeInteger(body.reservationId) || Number(body.reservationId) < 1) {
    return NextResponse.json({ error: "Pilih reservasi yang valid." }, { status: 400 });
  }
  const reservationId = Number(body.reservationId);
  const mode = process.env.PAYMENT_MODE || "offline";
  if (mode !== "offline" && mode !== "midtrans") return NextResponse.json({ error: "PAYMENT_MODE harus bernilai offline atau midtrans." }, { status: 500 });
  const midtrans = mode === "midtrans" ? getMidtransConfig(true) : null;
  if (midtrans && !midtrans.ok) return NextResponse.json({ error: midtrans.error }, { status: 503 });

  const [rows] = await pool.execute<(RowDataPacket & { id: number; total_amount: number; status: string })[]>(
    "SELECT id, total_amount, status FROM reservations WHERE id=? AND user_id=?",
    [reservationId, auth.user!.id],
  );
  const reservation = rows[0];
  if (!reservation) return NextResponse.json({ error: "Reservasi tidak ditemukan pada akun ini." }, { status: 404 });
  if (reservation.status !== "pending_payment") {
    return NextResponse.json({ error: `Reservasi berstatus ${reservationStatusLabel(reservation.status)} dan tidak menunggu pembayaran.` }, { status: 409 });
  }

  const amount = Number(reservation.total_amount);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return NextResponse.json({ error: "Total reservasi harus berupa nominal Rupiah positif tanpa pecahan." }, { status: 400 });
  }
  const provider = mode === "midtrans" ? "midtrans" : "offline_demo";
  const orderId = `CS-${reservationId}-${randomUUID().slice(0, 8)}`;
  let activeOrderId = "";
  let existingRedirectUrl = "";
  let holdSeconds = 0;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [locked] = await connection.execute<(RowDataPacket & { status: string; hold_seconds: number })[]>(
      `SELECT status,
              GREATEST(TIMESTAMPDIFF(SECOND, NOW(), DATE_ADD(created_at, INTERVAL 15 MINUTE)), 0) AS hold_seconds
       FROM reservations WHERE id=? AND user_id=? FOR UPDATE`,
      [reservationId, auth.user!.id],
    );
    if (!locked[0]) {
      await connection.rollback();
      return NextResponse.json({ error: "Reservasi tidak ditemukan pada akun ini." }, { status: 404 });
    }
    if (locked[0].status !== "pending_payment") {
      await connection.rollback();
      return NextResponse.json({ error: `Reservasi berstatus ${reservationStatusLabel(locked[0].status)} dan tidak menunggu pembayaran.` }, { status: 409 });
    }
    holdSeconds = Number(locked[0].hold_seconds);
    if (holdSeconds < 60) {
      await connection.execute("UPDATE reservations SET status='expired' WHERE id=? AND status='pending_payment'", [reservationId]);
      await connection.execute("UPDATE payments SET status='expired' WHERE reservation_id=? AND status='pending'", [reservationId]);
      await connection.commit();
      return NextResponse.json({ error: "Batas waktu reservasi berakhir. Silakan buat reservasi baru." }, { status: 409 });
    }
    const [existing] = await connection.execute<(RowDataPacket & {
      provider_order_id: string; status: string; provider: string; snap_redirect_url: string | null; processing_seconds: number;
    })[]>(
      `SELECT provider_order_id, status, provider, snap_redirect_url,
              GREATEST(TIMESTAMPDIFF(SECOND, updated_at, NOW()), 0) AS processing_seconds
       FROM payments WHERE reservation_id=? AND status='pending' ORDER BY id DESC LIMIT 1 FOR UPDATE`,
      [reservationId],
    );
    if (existing[0]) {
      if (existing[0].provider === provider && (provider === "offline_demo" || existing[0].snap_redirect_url)) {
        activeOrderId = existing[0].provider_order_id;
        existingRedirectUrl = existing[0].snap_redirect_url || "";
        await connection.commit();
      } else if (existing[0].provider === "midtrans" && provider === "midtrans") {
        if (Number(existing[0].processing_seconds) < 30) {
          await connection.commit();
          return NextResponse.json(
            { mode: "midtrans", status: "processing", retryAfterSeconds: 2 },
            { status: 202, headers: { "Retry-After": "2" } },
          );
        }
        await connection.execute("UPDATE payments SET status='failed' WHERE provider_order_id=? AND status='pending'", [existing[0].provider_order_id]);
        await connection.execute<ResultSetHeader>(
          "INSERT INTO payments (reservation_id, provider, provider_order_id, amount) VALUES (?, ?, ?, ?)",
          [reservationId, provider, orderId, amount],
        );
        activeOrderId = orderId;
        await connection.commit();
      } else {
        await connection.execute("UPDATE payments SET status='failed' WHERE provider_order_id=?", [existing[0].provider_order_id]);
        await connection.execute<ResultSetHeader>(
          "INSERT INTO payments (reservation_id, provider, provider_order_id, amount) VALUES (?, ?, ?, ?)",
          [reservationId, provider, orderId, amount],
        );
        activeOrderId = orderId;
        await connection.commit();
      }
    } else {
      await connection.execute<ResultSetHeader>(
        "INSERT INTO payments (reservation_id, provider, provider_order_id, amount) VALUES (?, ?, ?, ?)",
        [reservationId, provider, orderId, amount],
      );
      activeOrderId = orderId;
      await connection.commit();
    }
  } catch (error) {
    await connection.rollback();
    console.error("Payment initialization failed:", error);
    return NextResponse.json({ error: "Pembayaran tidak dapat disiapkan." }, { status: 500 });
  } finally {
    connection.release();
  }

  if (provider === "offline_demo") return NextResponse.json({ mode: "offline_demo", orderId: activeOrderId, message: "Demo payment only; no real money is charged." });
  if (!midtrans || !midtrans.ok) return NextResponse.json({ error: "Konfigurasi Midtrans tidak tersedia." }, { status: 503 });
  const { config } = midtrans;
  if (existingRedirectUrl) {
    const redirectUrl = trustedRedirectUrl(existingRedirectUrl, config.isProduction);
    if (redirectUrl) return NextResponse.json({ mode: "midtrans", orderId: activeOrderId, redirectUrl });
    await markPaymentFailed(activeOrderId);
    return NextResponse.json({ error: "URL checkout Midtrans yang tersimpan tidak valid. Silakan coba lagi." }, { status: 502 });
  }
  const baseUrl = config.isProduction ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
  const expiryMinutes = Math.floor(holdSeconds / 60);
  try {
    const snapResponse = await fetch(`${baseUrl}/snap/v1/transactions`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.serverKey}:`).toString("base64")}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        transaction_details: { order_id: activeOrderId, gross_amount: amount },
        expiry: {
          start_time: `${new Date().toISOString().slice(0, 19).replace("T", " ")} +0000`,
          unit: "minute",
          duration: expiryMinutes,
        },
        customer_details: { first_name: auth.user!.name, email: auth.user!.email },
        callbacks: { finish: `${config.appUrl}/account/reservations` },
      }),
    });
    const responseText = await snapResponse.text();
    let snap: SnapResponse | null = null;
    try {
      snap = JSON.parse(responseText) as SnapResponse;
    } catch {
      snap = null;
    }
    let detail = midtransErrorMessage(responseText, [config.serverKey, config.clientKey]);
    if (snapResponse.status === 401 && detail === "Midtrans tidak mengirimkan detail kesalahan.") {
      detail = "Midtrans menolak Server Key. Gunakan Server Key aktif dengan izin Snap Checkout Write; jangan gunakan Signature Secret Key atau Client Key.";
    } else if (snapResponse.status === 403 && detail === "Midtrans tidak mengirimkan detail kesalahan.") {
      detail = "Server Key tidak memiliki izin untuk membuat transaksi Snap Checkout.";
    }
    if (!snapResponse.ok || !snap?.redirect_url) {
      console.error("Midtrans rejected payment setup:", { httpStatus: snapResponse.status, detail });
      await markPaymentFailed(activeOrderId);
      return NextResponse.json(
        { error: `Midtrans gagal menyiapkan pembayaran (HTTP ${snapResponse.status}). Detail dari Midtrans: ${detail}` },
        { status: 502 },
      );
    }

    const redirectUrl = trustedRedirectUrl(snap.redirect_url, config.isProduction);
    if (!redirectUrl) {
      console.error("Midtrans returned a checkout URL with an unexpected host.");
      await markPaymentFailed(activeOrderId);
      return NextResponse.json({ error: "Midtrans mengembalikan URL checkout yang tidak valid." }, { status: 502 });
    }

    const [saved] = await pool.execute<ResultSetHeader>(
      "UPDATE payments SET snap_redirect_url=? WHERE provider_order_id=? AND status='pending'",
      [redirectUrl, activeOrderId],
    );
    if (!saved.affectedRows) {
      await markPaymentFailed(activeOrderId);
      return NextResponse.json({ error: "Sesi pembayaran tidak dapat disimpan. Silakan coba lagi." }, { status: 409 });
    }
    return NextResponse.json({ mode: "midtrans", orderId: activeOrderId, token: snap.token, redirectUrl });
  } catch (error) {
    const detail = midtransErrorMessage(
      JSON.stringify({ message: error instanceof Error ? error.message : "Kesalahan jaringan yang tidak diketahui." }),
      [config.serverKey, config.clientKey],
    );
    console.error("Midtrans request failed:", detail);
    await markPaymentFailed(activeOrderId);
    return NextResponse.json({ error: `Tidak dapat menghubungi Midtrans atau menyimpan sesi checkout. Detail: ${detail}` }, { status: 502 });
  }
}
