import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "@/lib/db";
import { createSession, type AppRole } from "@/lib/auth";
import type { RowDataPacket } from "mysql2";

const schema = z.object({
  identifier: z.string().trim().min(1).max(190),
  password: z.string().min(1).max(128),
  portal: z.boolean().optional(),
});
type LoginRow = RowDataPacket & { id: number; password_hash: string; role: AppRole };

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a username or email and password." }, { status: 400 });
  const { identifier, password, portal } = parsed.data;
  try {
    const [rows] = await pool.execute<LoginRow[]>(
      portal
        ? "SELECT id, password_hash, role FROM users WHERE (username=? OR email=?) AND role <> 'user' AND is_active=TRUE LIMIT 1"
        : "SELECT id, password_hash, role FROM users WHERE email=? AND role='user' AND is_active=TRUE LIMIT 1",
      portal ? [identifier, identifier.toLowerCase()] : [identifier.toLowerCase()],
    );
    const account = rows[0];
    if (!account || !(await bcrypt.compare(password, account.password_hash))) {
      return NextResponse.json({ error: "Username/email or password is incorrect." }, { status: 401 });
    }
    if (portal ? account.role === "user" : account.role !== "user") {
      return NextResponse.json({ error: "Use the correct sign-in portal for this account." }, { status: 403 });
    }
    await createSession(account.id);
    return NextResponse.json({ redirect: portal ? `/portal/${account.role}` : "/account" });
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
