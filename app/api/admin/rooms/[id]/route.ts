import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";
import { roomSchema } from "../route";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Kamar tidak valid." }, { status: 400 });
  const parsed = roomSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Periksa kembali detail kamar." }, { status: 400 });
  const r = parsed.data;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM rooms WHERE id=? FOR UPDATE",
      [id],
    );
    if (!existing.length) {
      await connection.rollback();
      return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });
    }
    if (r.status !== "available") {
      const [reservations] = await connection.execute<RowDataPacket[]>(
        `SELECT id FROM reservations
         WHERE room_id=? AND check_out > CURDATE()
         AND (status IN ('confirmed','checked_in') OR (status='pending_payment' AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)))
         LIMIT 1`,
        [id],
      );
      if (reservations.length) {
        await connection.rollback();
        return NextResponse.json({ error: "Kamar memiliki reservasi aktif atau mendatang sehingga tidak dapat dinonaktifkan." }, { status: 409 });
      }
    }
    await connection.execute<ResultSetHeader>(
      `UPDATE rooms SET room_number=?, room_type_id=?, price_per_night=?, capacity=?, description=?, amenities=?, image_url=?, status=? WHERE id=?`,
      [r.roomNumber, r.roomTypeId, r.pricePerNight, r.capacity, r.description ?? null, JSON.stringify(r.amenities), r.imageUrl ?? null, r.status, id],
    );
    await connection.commit();
    return NextResponse.json({ ok: true });
  } catch (error) {
    await connection.rollback();
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") return NextResponse.json({ error: "Nomor kamar tersebut sudah digunakan." }, { status: 409 });
    console.error("Room update failed:", error);
    return NextResponse.json({ error: "Tidak dapat memperbarui kamar." }, { status: 500 });
  } finally {
    connection.release();
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "Kamar tidak valid." }, { status: 400 });
  try {
    const [result] = await pool.execute<ResultSetHeader>("DELETE FROM rooms WHERE id=?", [id]);
    if (!result.affectedRows) return NextResponse.json({ error: "Kamar tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if ((error as { code?: string }).code === "ER_ROW_IS_REFERENCED_2") {
      return NextResponse.json({ error: "Kamar memiliki riwayat reservasi. Nonaktifkan kamar, jangan hapus." }, { status: 409 });
    }
    console.error("Room deletion failed:", error);
    return NextResponse.json({ error: "Tidak dapat menghapus kamar." }, { status: 500 });
  }
}
