import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import type { PoolConnection } from "mysql2/promise";
import type { RowDataPacket } from "mysql2";

export const SESSION_COOKIE = "carel_session";
const SESSION_DAYS = 7;

export type AppRole = "user" | "admin" | "staff" | "manager";
export type AuthUser = { id: number; name: string; email: string; role: AppRole; phone: string | null };
type UserRow = RowDataPacket & AuthUser;

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type NewSession = { token: string; expiresAt: Date };

export async function createSessionRecord(userId: number, executor: PoolConnection | typeof pool = pool): Promise<NewSession> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await executor.execute(
    "INSERT INTO auth_sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
    [userId, tokenDigest(token), expiresAt],
  );
  return { token, expiresAt };
}

export async function setSessionCookie(session: NewSession) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: session.expiresAt,
  });
}

export async function createSession(userId: number) {
  const session = await createSessionRecord(userId);
  await setSessionCookie(session);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [rows] = await pool.execute<UserRow[]>(
    `SELECT u.id, u.name, u.email, u.role, u.phone
     FROM auth_sessions s JOIN users u ON u.id=s.user_id
     WHERE s.token_hash=? AND s.expires_at > NOW() AND u.is_active=TRUE LIMIT 1`,
    [tokenDigest(token)],
  );
  return rows[0] ?? null;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await pool.execute("DELETE FROM auth_sessions WHERE token_hash=?", [tokenDigest(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "user") redirect("/login");
  return user;
}

export async function requireRole(roles: AppRole[]): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user || user.role === "user") redirect("/portal/login");
  if (!roles.includes(user.role)) redirect("/portal/unauthorized");
  return user;
}
