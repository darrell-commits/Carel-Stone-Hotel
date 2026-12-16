import AppHeader from "@/components/PortalNav";
import StaffReservationWorkspace from "@/components/StaffReservationWorkspace";
import { requireRole } from "@/lib/auth";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export const dynamic = "force-dynamic";

export default async function StaffReservationsPage() {
  await requireRole(["staff"]);
  const [dateRows] = await pool.execute<(RowDataPacket & { today: string })[]>(
    "SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today",
  );
  return (
    <>
      <AppHeader role="staff" />
      <main className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Meja resepsionis</p>
        <h1 className="h2 my-4">Reservasi & tamu walk-in.</h1>
        <StaffReservationWorkspace mode="reservations" today={dateRows[0].today} />
      </main>
    </>
  );
}
