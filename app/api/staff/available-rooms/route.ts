import { NextResponse } from "next/server";
import { z } from "zod";
import type { RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";

const querySchema = z.object({
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.coerce.number().int().min(1).max(20),
});

function validDate(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function GET(request: Request) {
  const auth = await apiUser(["staff"]);
  if (auth.response) return auth.response;

  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success || !validDate(parsed.data.checkIn) || !validDate(parsed.data.checkOut) || parsed.data.checkOut <= parsed.data.checkIn) {
    return NextResponse.json({ error: "Tanggal menginap atau jumlah tamu tidak valid." }, { status: 400 });
  }
  try {
    const [todayRows] = await pool.execute<(RowDataPacket & { today: string })[]>(
      "SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today",
    );
    if (parsed.data.checkIn < todayRows[0].today) {
      return NextResponse.json({ error: "Tanggal check-in tidak boleh sebelum hari ini." }, { status: 400 });
    }

    const [rooms] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
      `SELECT r.id, r.room_number, r.price_per_night, r.capacity, t.name AS room_type
       FROM rooms r JOIN room_types t ON t.id=r.room_type_id
       WHERE r.status='available' AND r.housekeeping_status='ready' AND r.capacity >= ?
       AND NOT EXISTS (
         SELECT 1 FROM reservations b WHERE b.room_id=r.id AND b.check_in < ? AND b.check_out > ?
         AND (b.status IN ('confirmed','checked_in')
           OR (b.status='pending_payment' AND b.created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)))
       )
       ORDER BY r.price_per_night, r.room_number`,
      [parsed.data.guests, parsed.data.checkOut, parsed.data.checkIn],
    );
    return NextResponse.json(rooms);
  } catch (error) {
    console.error("Front desk room availability check failed:", error);
    return NextResponse.json({ error: "Tidak dapat memeriksa ketersediaan kamar." }, { status: 500 });
  }
}
