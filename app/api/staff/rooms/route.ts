import { NextResponse } from "next/server";
import { z } from "zod";
import type { RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";

const updateSchema = z.object({
  roomId: z.number().int().positive(),
  status: z.enum(["ready", "cleaning"]),
});

export async function GET() {
  const auth = await apiUser(["admin", "staff"]);
  if (auth.response) return auth.response;
  try {
    const [rooms] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
      `SELECT r.id, r.room_number, r.status, r.housekeeping_status, t.name AS room_type
       FROM rooms r JOIN room_types t ON t.id=r.room_type_id
       WHERE r.status <> 'inactive'
       ORDER BY r.room_number`,
    );
    return NextResponse.json(rooms);
  } catch (error) {
    console.error("Staff room list failed:", error);
    return NextResponse.json({ error: "Tidak dapat memuat operasional kamar." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await apiUser(["admin", "staff"]);
  if (auth.response) return auth.response;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Pilih status kamar yang valid." }, { status: 400 });

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<
      (RowDataPacket & { housekeeping_status: string; room_status: string; occupied: number })[]
    >(
      `SELECT r.housekeeping_status, r.status AS room_status,
              EXISTS(SELECT 1 FROM reservations b WHERE b.room_id=r.id AND b.status='checked_in') AS occupied
       FROM rooms r WHERE r.id=? FOR UPDATE`,
      [parsed.data.roomId],
    );
    const room = rows[0];
    if (!room) {
      await connection.rollback();
      return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });
    }
    if (room.occupied || room.housekeeping_status === "occupied") {
      await connection.rollback();
      return NextResponse.json({ error: "Kamar yang ditempati hanya dapat dikosongkan setelah tamu check-out." }, { status: 409 });
    }
    if (room.room_status === "maintenance") {
      await connection.rollback();
      return NextResponse.json({ error: "Kamar dalam perawatan dan tidak dapat disiapkan untuk tamu." }, { status: 409 });
    }
    const validTransition =
      (room.housekeeping_status === "needs_cleaning" && parsed.data.status === "cleaning") ||
      (room.housekeeping_status === "cleaning" && parsed.data.status === "ready");
    if (!validTransition) {
      await connection.rollback();
      return NextResponse.json({ error: "Perubahan status kamar tidak sesuai dengan tahap pembersihan saat ini." }, { status: 409 });
    }
    await connection.execute(
      "UPDATE rooms SET housekeeping_status=? WHERE id=?",
      [parsed.data.status, parsed.data.roomId],
    );
    await connection.commit();
    return NextResponse.json({ ok: true });
  } catch (error) {
    await connection.rollback();
    console.error("Room housekeeping update failed:", error);
    return NextResponse.json({ error: "Tidak dapat memperbarui status kamar." }, { status: 500 });
  } finally {
    connection.release();
  }
}
