import AppHeader from "@/components/PortalNav";
import StaffReservationWorkspace from "@/components/StaffReservationWorkspace";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function StaffCheckInPage() {
  await requireRole(["staff"]);
  return (
    <>
      <AppHeader role="staff" />
      <main className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Kedatangan tamu</p>
        <h1 className="h2 my-4">Verifikasi & check-in.</h1>
        <StaffReservationWorkspace mode="check-in" />
      </main>
    </>
  );
}
