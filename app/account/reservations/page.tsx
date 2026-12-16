import AppHeader from "@/components/AppHeader";
import ReservationHistory from "@/components/ReservationHistory";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function ReservationsPage() {
  await requireUser();
  return <><AppHeader /><main className="mx-auto max-w-6xl px-6 py-16"><p className="text-sm uppercase tracking-[.25em] text-gold">Your account</p><h1 className="h2 my-4">Reservations.</h1><ReservationHistory /></main></>;
}
