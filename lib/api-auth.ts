import { getCurrentUser, type AppRole } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function apiUser(roles?: AppRole[]) {
  const user = await getCurrentUser();
  if (!user) {
    return { user: null, response: NextResponse.json({ error: "Authentication or permission required." }, { status: 401 }) };
  }
  if (roles && !roles.includes(user.role)) {
    return { user: null, response: NextResponse.json({ error: "This account is not permitted to perform this action." }, { status: 403 }) };
  }
  return { user, response: null };
}
