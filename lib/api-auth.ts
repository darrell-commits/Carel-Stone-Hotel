import { getCurrentUser, type AppRole } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function apiUser(roles?: AppRole[]) {
  const user = await getCurrentUser();
  if (!user) {
    return { user: null, response: NextResponse.json({ error: "Silakan masuk atau pastikan akun Anda memiliki izin." }, { status: 401 }) };
  }
  if (roles && !roles.includes(user.role)) {
    return { user: null, response: NextResponse.json({ error: "Akun ini tidak memiliki izin untuk melakukan tindakan tersebut." }, { status: 403 }) };
  }
  return { user, response: null };
}
