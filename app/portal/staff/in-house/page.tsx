import AppHeader from "@/components/PortalNav";
import StaffReservationWorkspace from "@/components/StaffReservationWorkspace";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function StaffInHousePage() {
  await requireRole(["staff"]);
  return (
    <>
      <AppHeader role="staff" />
      <main className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Tamu aktif</p>
        <h1 className="h2 my-4">Tamu sedang menginap.</h1>
        <StaffReservationWorkspace mode="in-house" />
      </main>
    </>
  );
}
