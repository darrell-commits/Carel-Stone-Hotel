import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(5000).nullable().optional(),
  capacity: z.number().int().min(1).max(20),
  basePrice: z.number().nonnegative().max(1000000000),
  amenities: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
});

export async function GET() {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const [rows] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>("SELECT * FROM room_types ORDER BY name");
  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Periksa kembali detail tipe kamar." }, { status: 400 });
  const v = parsed.data;
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO room_types (name, description, capacity, base_price, amenities) VALUES (?, ?, ?, ?, ?)",
      [v.name, v.description ?? null, v.capacity, v.basePrice, JSON.stringify(v.amenities)],
    );
    return NextResponse.json({ id: result.insertId }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") return NextResponse.json({ error: "Tipe kamar tersebut sudah ada." }, { status: 409 });
    console.error("Room type creation failed:", error);
    return NextResponse.json({ error: "Tidak dapat menyimpan tipe kamar." }, { status: 500 });
  }
}
