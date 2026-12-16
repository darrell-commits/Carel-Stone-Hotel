import { randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";
import { listOperationsReservations } from "@/lib/operations-reservations";

const methods = ["cash", "card", "bank_transfer", "other"] as const;
const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().max(190),
  phone: z.string().trim().min(6).max(30),
  roomId: z.number().int().positive(),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.number().int().min(1).max(20),
  amountPaid: z.number().finite().min(0).max(1_000_000_000),
  paymentMethod: z.enum(methods).optional(),
});

function validDate(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function GET() {
  const auth = await apiUser(["staff"]);
  if (auth.response) return auth.response;
  return NextResponse.json(await listOperationsReservations());
}

export async function POST(request: Request) {
  const auth = await apiUser(["staff"]);
  if (auth.response) return auth.response;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Periksa kembali data tamu, kamar, tanggal, dan pembayaran." }, { status: 400 });
  const data = parsed.data;
  if (!validDate(data.checkIn) || !validDate(data.checkOut) || data.checkOut <= data.checkIn) {
    return NextResponse.json({ error: "Tanggal check-out harus setelah tanggal check-in." }, { status: 400 });
  }
  if (data.amountPaid > 0 && !data.paymentMethod) {
    return NextResponse.json({ error: "Pilih metode pembayaran yang diterima." }, { status: 400 });
  }

  let today: string;
  try {
    const [todayRows] = await pool.execute<(RowDataPacket & { today: string })[]>(
      "SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today",
    );
    today = todayRows[0].today;
  } catch (error) {
    console.error("Walk-in reservation date check failed:", error);
    return NextResponse.json({ error: "Tidak dapat memeriksa tanggal reservasi." }, { status: 500 });
  }
  if (data.checkIn < today) return NextResponse.json({ error: "Tanggal check-in tidak boleh sebelum hari ini." }, { status: 400 });
  const nights = Math.round((Date.parse(`${data.checkOut}T00:00:00.000Z`) - Date.parse(`${data.checkIn}T00:00:00.000Z`)) / 86400000);
  if (!Number.isSafeInteger(nights) || nights < 1 || nights > 90) {
    return NextResponse.json({ error: "Masa inap harus antara 1 sampai 90 malam." }, { status: 400 });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [roomRows] = await connection.execute<
      (RowDataPacket & { price_per_night: number | string; capacity: number; status: string; housekeeping_status: string })[]
    >(
      "SELECT price_per_night, capacity, status, housekeeping_status FROM rooms WHERE id=? FOR UPDATE",
      [data.roomId],
    );
    const room = roomRows[0];
    if (!room || room.status !== "available" || room.housekeeping_status !== "ready") {
      await connection.rollback();
      return NextResponse.json({ error: "Kamar tidak tersedia atau belum siap digunakan." }, { status: 409 });
    }
    if (data.guests > room.capacity) {
      await connection.rollback();
      return NextResponse.json({ error: `Kamar ini hanya dapat menampung ${room.capacity} tamu.` }, { status: 400 });
    }
    const [conflicts] = await connection.execute<RowDataPacket[]>(
      `SELECT id FROM reservations
       WHERE room_id=? AND check_in < ? AND check_out > ?
       AND (status IN ('confirmed','checked_in')
         OR (status='pending_payment' AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)))
       LIMIT 1 FOR UPDATE`,
      [data.roomId, data.checkOut, data.checkIn],
    );
    if (conflicts.length) {
      await connection.rollback();
      return NextResponse.json({ error: "Kamar sudah dipesan pada sebagian atau seluruh tanggal tersebut." }, { status: 409 });
    }

    const total = Math.round(Number(room.price_per_night) * nights * 100) / 100;
    if (!Number.isFinite(total) || total < 0 || data.amountPaid > total) {
      await connection.rollback();
      return NextResponse.json({ error: "Jumlah pembayaran tidak boleh melebihi total tagihan." }, { status: 400 });
    }

    const email = data.email.toLowerCase();
    const [userRows] = await connection.execute<
      (RowDataPacket & { id: number; role: string; is_active: number | boolean })[]
    >("SELECT id, role, is_active FROM users WHERE email=? FOR UPDATE", [email]);
    let guestId: number;
    if (userRows[0]) {
      if (userRows[0].role !== "user" || !userRows[0].is_active) {
        await connection.rollback();
        return NextResponse.json({ error: "Email tersebut terhubung ke akun yang tidak dapat digunakan sebagai akun tamu." }, { status: 409 });
      }
      guestId = userRows[0].id;
      await connection.execute("UPDATE users SET name=?, phone=? WHERE id=?", [data.name, data.phone, guestId]);
    } else {
      const passwordHash = await bcrypt.hash(randomBytes(32).toString("base64url"), 10);
      const [guestResult] = await connection.execute<ResultSetHeader>(
        "INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'user', ?)",
        [data.name, email, passwordHash, data.phone],
      );
      guestId = guestResult.insertId;
    }

    const status = data.amountPaid >= total ? "confirmed" : "pending_payment";
    const [reservationResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO reservations (user_id, room_id, check_in, check_out, guests, nights, price_per_night, total_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [guestId, data.roomId, data.checkIn, data.checkOut, data.guests, nights, room.price_per_night, total, status],
    );
    const reservationId = reservationResult.insertId;
    if (data.amountPaid > 0 && data.paymentMethod) {
      await connection.execute<ResultSetHeader>(
        `INSERT INTO payments (reservation_id, provider, provider_order_id, amount, status, payment_type, paid_at)
         VALUES (?, 'front_desk', ?, ?, 'paid', ?, NOW())`,
        [reservationId, `FD-${reservationId}-${randomUUID().slice(0, 8)}`, data.amountPaid, data.paymentMethod],
      );
    }

    await connection.commit();
    return NextResponse.json({
      id: reservationId,
      total,
      paid: data.amountPaid,
      due: Math.max(0, total - data.amountPaid),
      status,
    }, { status: 201 });
  } catch (error) {
    await connection.rollback();
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      return NextResponse.json({ error: "Email tamu tersebut baru saja digunakan. Muat ulang data dan coba lagi." }, { status: 409 });
    }
    console.error("Walk-in reservation creation failed:", error);
    return NextResponse.json({ error: "Tidak dapat membuat reservasi tamu langsung." }, { status: 500 });
  } finally {
    connection.release();
  }
}
