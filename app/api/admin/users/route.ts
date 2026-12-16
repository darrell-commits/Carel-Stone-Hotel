import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { ResultSetHeader } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  username: z.string().trim().min(3).max(60).regex(/^[a-zA-Z0-9._-]+$/),
  email: z.string().trim().email().max(190),
  password: z.string().min(8).max(128),
  role: z.enum(["admin", "staff", "manager"]),
});

export async function GET() {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const [rows] = await pool.execute<(RowDataPacket & Record<string, unknown>)[]>(
    "SELECT id, name, username, email, role, phone, is_active, created_at FROM users ORDER BY created_at DESC",
  );
  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Periksa kembali data anggota tim dan kata sandinya." }, { status: 400 });
  const data = parsed.data;
  const passwordHash = await bcrypt.hash(data.password, 12);
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO users (name, username, email, password_hash, role)
       VALUES (?, ?, ?, ?, ?)`,
      [data.name, data.username, data.email.toLowerCase(), passwordHash, data.role],
    );
    return NextResponse.json({ id: result.insertId }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      return NextResponse.json({ error: "Nama pengguna atau email tersebut sudah digunakan." }, { status: 409 });
    }
    console.error("Team account creation failed:", error);
    return NextResponse.json({ error: "Tidak dapat membuat akun tim." }, { status: 500 });
  }
}
