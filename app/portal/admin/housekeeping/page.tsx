import AppHeader from "@/components/PortalNav";
import StaffRooms from "@/components/StaffRooms";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminHousekeepingPage() {
  await requireRole(["admin"]);
  return (
    <>
      <AppHeader role="admin" />
      <main className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Administrasi · Operasional kamar</p>
        <h1 className="h2 my-4">Tata graha & <em>kesiapan kamar.</em></h1>
        <p className="mb-8 max-w-2xl leading-7 text-walnut/80">Pantau status kamar sejak check-out, proses pembersihan, hingga siap digunakan. Kamar yang masih ditempati hanya dapat dikosongkan setelah tamu check-out.</p>
        <StaffRooms />
      </main>
    </>
  );
}
