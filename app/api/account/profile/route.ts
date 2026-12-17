import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";

export async function GET() {
  const auth = await apiUser(["user"]);
  if (auth.response) return auth.response;
  const [rows] = await pool.execute<(RowDataPacket & { phone: string | null; created_at: string })[]>(
    "SELECT phone, created_at FROM users WHERE id=?",
    [auth.user!.id],
  );
  return NextResponse.json({ ...auth.user, ...rows[0] });
}

export async function PATCH(request: Request) {
  const auth = await apiUser(["user"]);
  if (auth.response) return auth.response;
  const parsed = z.object({ name: z.string().trim().min(2).max(120), phone: z.string().trim().max(30).nullable() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Masukkan nama dan nomor telepon yang valid." }, { status: 400 });
  await pool.execute<ResultSetHeader>("UPDATE users SET name=?, phone=? WHERE id=?", [parsed.data.name, parsed.data.phone || null, auth.user!.id]);
  return NextResponse.json({ ok: true });
}
