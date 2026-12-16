import { NextResponse } from "next/server";
import { z } from "zod";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { apiUser } from "@/lib/api-auth";
import { pool } from "@/lib/db";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await apiUser(["admin"]);
  if (auth.response) return auth.response;
  const { id } = await params;
  const parsed = z.union([
    z.object({ isActive: z.boolean() }),
    z.object({ role: z.enum(["user", "admin", "staff", "manager"]) }),
  ]).safeParse(await request.json().catch(() => null));
  if (!/^\d+$/.test(id) || !parsed.success) return NextResponse.json({ error: "Perubahan akun tidak valid." }, { status: 400 });
  const changes = parsed.data;
  if (Number(id) === auth.user!.id && ("isActive" in changes ? !changes.isActive : changes.role !== "admin")) {
    return NextResponse.json({ error: "Anda tidak dapat menonaktifkan atau mengubah akun admin sendiri." }, { status: 400 });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [users] = await connection.execute<(RowDataPacket & { role: string; is_active: number })[]>(
      "SELECT role, is_active FROM users WHERE id=? FOR UPDATE",
      [id],
    );
    const user = users[0];
    if (!user) {
      await connection.rollback();
      return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
    }
    const removesActiveAdmin = user.role === "admin" &&
      (("isActive" in changes && !changes.isActive) || ("role" in changes && changes.role !== "admin"));
    if (removesActiveAdmin) {
      const [admins] = await connection.execute<(RowDataPacket & { total: number })[]>(
        "SELECT COUNT(*) AS total FROM users WHERE role='admin' AND is_active=TRUE",
      );
      if (admins[0].total <= 1) {
        await connection.rollback();
        return NextResponse.json({ error: "Akun admin aktif terakhir tidak dapat dinonaktifkan atau diturunkan perannya." }, { status: 409 });
      }
    }
    let result: ResultSetHeader;
    if ("isActive" in changes) {
      [result] = await connection.execute<ResultSetHeader>("UPDATE users SET is_active=? WHERE id=?", [changes.isActive, id]);
      if (!changes.isActive) await connection.execute("DELETE FROM auth_sessions WHERE user_id=?", [id]);
    } else {
      [result] = await connection.execute<ResultSetHeader>("UPDATE users SET role=? WHERE id=?", [changes.role, id]);
    }
    await connection.commit();
    return NextResponse.json({ ok: result.affectedRows > 0 });
  } catch (error) {
    await connection.rollback();
    console.error("Account update failed:", error);
    return NextResponse.json({ error: "Tidak dapat memperbarui akun." }, { status: 500 });
  } finally {
    connection.release();
  }
}
