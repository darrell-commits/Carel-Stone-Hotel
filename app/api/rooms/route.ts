import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export type RoomRecord = {
  id: number; room_number: string; room_type_id: number; type_name: string; price_per_night: number;
  capacity: number; description: string | null; amenities: string[] | null; image_url: string | null; status: string;
};
type RoomRow = RowDataPacket & RoomRecord;

export async function GET() {
  try {
    const [rooms] = await pool.execute<RoomRow[]>(
      `SELECT r.id, r.room_number, r.room_type_id, t.name AS type_name, r.price_per_night, r.capacity,
              r.description, r.amenities, r.image_url, r.status
       FROM rooms r JOIN room_types t ON t.id=r.room_type_id
       WHERE r.status='available' AND r.housekeeping_status='ready' ORDER BY r.price_per_night`,
    );
    return NextResponse.json(rooms.map((room) => ({ ...room, amenities: typeof room.amenities === "string" ? JSON.parse(room.amenities) : room.amenities })));
  } catch (error) {
    console.error("Room listing failed:", error);
    return NextResponse.json({ error: "Kamar tidak dapat dimuat." }, { status: 500 });
  }
}
