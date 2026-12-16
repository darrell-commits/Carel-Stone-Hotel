import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";

const schema = z.object({
  roomNumber: z.string().trim().min(1).max(20),
  roomTypeId: z.number().int().positive(),
  pricePerNight: z.number().nonnegative().max(1000000000),
  capacity: z.number().int().min(1).max(20),
  description: z.string().trim().max(5000).nullable().optional(),
  amenities: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  imageUrl: z.string().max(1000).refine((value) => {
    if (/^\/images\/[A-Za-z0-9._/-]+$/.test(value) && !value.includes("..")) return true;
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }, "Use a local /images path or an http(s) URL.").nullable().optional(),
  status: z.enum(["available", "maintenance", "inactive"]).default("available"),
});

export async function GET() {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const [rooms] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
    `SELECT r.*, t.name AS type_name FROM rooms r JOIN room_types t ON t.id=r.room_type_id ORDER BY r.room_number`,
  );
  return NextResponse.json(rooms);
}

export async function POST(request: Request) {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Periksa kembali detail kamar." }, { status: 400 });
  const r = parsed.data;
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO rooms (room_number, room_type_id, price_per_night, capacity, description, amenities, image_url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [r.roomNumber, r.roomTypeId, r.pricePerNight, r.capacity, r.description ?? null, JSON.stringify(r.amenities), r.imageUrl ?? null, r.status],
    );
    return NextResponse.json({ id: result.insertId }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") return NextResponse.json({ error: "Nomor kamar tersebut sudah digunakan." }, { status: 409 });
    console.error("Room creation failed:", error);
    return NextResponse.json({ error: "Tidak dapat menyimpan kamar." }, { status: 500 });
  }
}

export { schema as roomSchema };
