import OperationsReservations from "@/components/OperationsReservations";
import AppHeader from "@/components/PortalNav";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function ManagerReservationsPage() {
  await requireRole(["manager"]);
  return <><AppHeader role="manager" /><main className="mx-auto max-w-7xl px-6 py-14"><p className="text-sm uppercase tracking-[.25em] text-gold">Management reports</p><h1 className="h2 my-4">Reservation monitoring.</h1><OperationsReservations /></main></>;
}
