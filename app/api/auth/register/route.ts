import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "@/lib/db";
import { createSessionRecord, setSessionCookie } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(190),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid name and email, and use a password with at least 8 characters." }, { status: 400 });
  const { name, email, password } = parsed.data;
  const hash = await bcrypt.hash(password, 12);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute<import("mysql2").ResultSetHeader>(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'user')",
      [name, email.toLowerCase(), hash],
    );
    const session = await createSessionRecord(result.insertId, connection);
    await connection.commit();
    await setSessionCookie(session);
    return NextResponse.json({ redirect: "/account" }, { status: 201 });
  } catch (error) {
    await connection.rollback();
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    console.error("Registration failed:", error);
    return NextResponse.json({ error: "Unable to create the account right now." }, { status: 500 });
  } finally {
    connection.release();
  }
}
