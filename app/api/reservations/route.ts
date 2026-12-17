import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";

const schema = z.object({
  roomId: z.number().int().positive(),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.number().int().min(1).max(20),
});

function validDate(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function GET() {
  const auth = await apiUser(["user"]);
  if (auth.response) return auth.response;
  try {
    const [rows] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
      `SELECT b.id, b.check_in, b.check_out, b.guests, b.nights, b.price_per_night, b.total_amount, b.status, b.created_at,
              r.room_number, t.name AS room_type, p.id AS payment_id, p.status AS payment_status, p.provider, p.provider_order_id
       FROM reservations b JOIN rooms r ON r.id=b.room_id JOIN room_types t ON t.id=r.room_type_id
       LEFT JOIN payments p ON p.id=(
         SELECT p2.id FROM payments p2 WHERE p2.reservation_id=b.id ORDER BY p2.id DESC LIMIT 1
       )
       WHERE b.user_id=? ORDER BY b.created_at DESC`,
      [auth.user!.id],
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Reservation history failed:", error);
    return NextResponse.json({ error: "Reservasi tidak dapat dimuat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await apiUser(["user"]);
  if (auth.response) return auth.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Periksa kembali kamar, tanggal, dan jumlah tamu." }, { status: 400 });
  const { roomId, checkIn, checkOut, guests } = parsed.data;
  if (!validDate(checkIn) || !validDate(checkOut) || checkOut <= checkIn) {
    return NextResponse.json({ error: "Pilih tanggal mendatang dan pastikan check-out setelah check-in." }, { status: 400 });
  }
  const [todayRows] = await pool.execute<(RowDataPacket & { today: string })[]>(
    "SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today",
  );
  if (checkIn < todayRows[0].today) {
    return NextResponse.json({ error: "Tanggal check-in tidak boleh sebelum hari ini." }, { status: 400 });
  }
  const nights = Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000);
  if (!Number.isSafeInteger(nights) || nights < 1 || nights > 90) return NextResponse.json({ error: "Masa inap harus antara 1 sampai 90 malam." }, { status: 400 });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [roomRows] = await connection.execute<(RowDataPacket & { price_per_night: number; capacity: number; status: string; housekeeping_status: string })[]>(
      "SELECT price_per_night, capacity, status, housekeeping_status FROM rooms WHERE id=? FOR UPDATE",
      [roomId],
    );
    const room = roomRows[0];
    if (!room || room.status !== "available" || room.housekeeping_status !== "ready") {
      await connection.rollback();
      return NextResponse.json({ error: "Kamar ini tidak tersedia." }, { status: 404 });
    }
    if (guests > room.capacity) {
      await connection.rollback();
      return NextResponse.json({ error: `Kamar ini hanya dapat menampung maksimal ${room.capacity} tamu.` }, { status: 400 });
    }
    const [conflicts] = await connection.execute<RowDataPacket[]>(
      `SELECT id FROM reservations
       WHERE room_id=? AND check_in < ? AND check_out > ?
       AND (status IN ('confirmed','checked_in') OR (status='pending_payment' AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)))
       LIMIT 1 FOR UPDATE`,
      [roomId, checkOut, checkIn],
    );
    if (conflicts.length) {
      await connection.rollback();
      return NextResponse.json({ error: "Kamar tersebut sudah dipesan pada sebagian atau seluruh tanggal yang dipilih." }, { status: 409 });
    }
    const total = Number(room.price_per_night) * nights;
    if (!Number.isSafeInteger(total)) {
      await connection.rollback();
      return NextResponse.json({ error: "Jumlah biaya reservasi tidak valid." }, { status: 400 });
    }
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO reservations (user_id, room_id, check_in, check_out, guests, nights, price_per_night, total_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [auth.user!.id, roomId, checkIn, checkOut, guests, nights, room.price_per_night, total],
    );
    await connection.commit();
    return NextResponse.json({ id: result.insertId, nights, total, status: "pending_payment" }, { status: 201 });
  } catch (error) {
    await connection.rollback();
    console.error("Reservation creation failed:", error);
    return NextResponse.json({ error: "Reservasi tidak dapat dibuat." }, { status: 500 });
  } finally {
    connection.release();
  }
}
