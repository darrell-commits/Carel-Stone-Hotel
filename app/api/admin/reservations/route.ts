import { NextResponse } from "next/server";
import { apiUser } from "@/lib/api-auth";
import { listOperationsReservations } from "@/lib/operations-reservations";

export async function GET() {
  const auth = await apiUser(["admin", "manager"]);
  if (auth.response) return auth.response;
  return NextResponse.json(await listOperationsReservations());
}
