import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });
  try {
    const [rows] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
      `SELECT r.id, r.room_number, r.room_type_id, t.name AS type_name, r.price_per_night, r.capacity,
              r.description, r.amenities, r.image_url, r.status
       FROM rooms r JOIN room_types t ON t.id=r.room_type_id WHERE r.id=? AND r.status='available' AND r.housekeeping_status='ready' LIMIT 1`,
      [id],
    );
    if (!rows[0]) return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });
    const room = rows[0];
    return NextResponse.json({ ...room, amenities: typeof room.amenities === "string" ? JSON.parse(room.amenities) : room.amenities });
  } catch (error) {
    console.error("Room detail failed:", error);
    return NextResponse.json({ error: "Detail kamar tidak dapat dimuat." }, { status: 500 });
  }
}
