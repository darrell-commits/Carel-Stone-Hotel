import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "@/lib/db";
import { createSessionRecord, setSessionCookie } from "@/lib/auth";
import { authFormRedirect, readAuthRequest } from "@/lib/auth-form";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(190),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const authRequest = await readAuthRequest(request);
  const parsed = schema.safeParse(authRequest.body);
  if (!parsed.success) {
    if (authRequest.isForm) return authFormRedirect(request, "/register", "invalid");
    return NextResponse.json({ error: "Masukkan nama dan email yang valid serta kata sandi minimal 8 karakter." }, { status: 400 });
  }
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
    if (authRequest.isForm) return authFormRedirect(request, "/account");
    return NextResponse.json({ redirect: "/account" }, { status: 201 });
  } catch (error) {
    await connection.rollback();
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      if (authRequest.isForm) return authFormRedirect(request, "/register", "exists");
      return NextResponse.json({ error: "Akun dengan email tersebut sudah terdaftar." }, { status: 409 });
    }
    console.error("Registration failed:", error);
    if (authRequest.isForm) return authFormRedirect(request, "/register", "unavailable");
    return NextResponse.json({ error: "Tidak dapat membuat akun saat ini." }, { status: 500 });
  } finally {
    connection.release();
  }
}
