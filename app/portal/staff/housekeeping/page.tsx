import AppHeader from "@/components/PortalNav";
import StaffRooms from "@/components/StaffRooms";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function StaffHousekeepingPage() {
  await requireRole(["staff"]);
  return (
    <>
      <AppHeader role="staff" />
      <main className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Operasional kamar</p>
        <h1 className="h2 my-4">Kesiapan kamar.</h1>
        <p className="mb-8 max-w-3xl leading-7 text-walnut/80">Setelah tamu check-out, ubah status kamar dari perlu dibersihkan menjadi sedang dibersihkan, lalu tandai siap setelah pemeriksaan selesai. Kamar dalam perawatan tidak dapat disiapkan.</p>
        <StaffRooms />
      </main>
    </>
  );
}
