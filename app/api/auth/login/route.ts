import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "@/lib/db";
import { createSession, type AppRole } from "@/lib/auth";
import type { RowDataPacket } from "mysql2";
import { authFormRedirect, readAuthRequest, safeInternalPath } from "@/lib/auth-form";

const schema = z.object({
  identifier: z.string().trim().min(1).max(190),
  password: z.string().min(1).max(128),
  portal: z.boolean(),
  nextPath: z.string().max(2048).optional(),
});
type LoginRow = RowDataPacket & { id: number; password_hash: string; role: AppRole };

export async function POST(request: Request) {
  const authRequest = await readAuthRequest(request);
  const body = authRequest.body && typeof authRequest.body === "object"
    ? authRequest.body as Record<string, unknown>
    : null;
  const parsed = schema.safeParse(body ? {
    ...body,
    identifier: body.identifier ?? body.email,
    portal: body.portal === true || body.portal === "true",
  } : null);
  if (!parsed.success) {
    if (authRequest.isForm) return authFormRedirect(request, body?.portal === "true" ? "/portal/login" : "/login", "invalid");
    return NextResponse.json({ error: "Masukkan nama pengguna atau email dan kata sandi." }, { status: 400 });
  }
  const { identifier, password, portal, nextPath } = parsed.data;
  try {
    const [rows] = await pool.execute<LoginRow[]>(
      portal
        ? "SELECT id, password_hash, role FROM users WHERE (username=? OR email=?) AND role <> 'user' AND is_active=TRUE LIMIT 1"
        : "SELECT id, password_hash, role FROM users WHERE email=? AND role='user' AND is_active=TRUE LIMIT 1",
      portal ? [identifier, identifier.toLowerCase()] : [identifier.toLowerCase()],
    );
    const account = rows[0];
    if (!account || !(await bcrypt.compare(password, account.password_hash))) {
      if (authRequest.isForm) return authFormRedirect(request, portal ? "/portal/login" : "/login", "invalid");
      return NextResponse.json({ error: "Nama pengguna/email atau kata sandi salah." }, { status: 401 });
    }
    if (portal ? account.role === "user" : account.role !== "user") {
      if (authRequest.isForm) return authFormRedirect(request, portal ? "/portal/login" : "/login", "portal");
      return NextResponse.json({ error: "Gunakan halaman masuk yang sesuai dengan jenis akun ini." }, { status: 403 });
    }
    await createSession(account.id);
    const requestedPath = safeInternalPath(nextPath);
    const allowedPath = requestedPath && (portal
      ? requestedPath.startsWith("/portal/") && requestedPath !== "/portal/login"
      : !requestedPath.startsWith("/portal/"));
    const redirectPath = allowedPath ? requestedPath : portal ? `/portal/${account.role}` : "/account";
    if (authRequest.isForm) return authFormRedirect(request, redirectPath);
    return NextResponse.json({ redirect: redirectPath });
  } catch (error) {
    console.error("Login failed:", error);
    if (authRequest.isForm) return authFormRedirect(request, portal ? "/portal/login" : "/login", "unavailable");
    return NextResponse.json({ error: "Tidak dapat masuk saat ini." }, { status: 500 });
  }
}
