import OperationsReservations from "@/components/OperationsReservations";
import AppHeader from "@/components/PortalNav";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function AdminReservationsPage() {
  await requireRole(["admin"]);
  return <><AppHeader role="admin" /><main className="mx-auto max-w-7xl px-6 py-14"><p className="text-sm uppercase tracking-[.25em] text-gold">Administrasi</p><h1 className="h2 my-4">Reservasi & pembayaran.</h1><OperationsReservations actions /></main></>;
}
