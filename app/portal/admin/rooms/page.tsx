import AppHeader from "@/components/PortalNav";
import AdminRoomManager from "@/components/AdminRoomManager";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function AdminRoomsPage() {
  await requireRole(["admin"]);
  return <><AppHeader role="admin" /><main className="mx-auto max-w-7xl px-6 py-14"><p className="text-sm uppercase tracking-[.25em] text-gold">Administrasi</p><h1 className="h2 my-4">Kamar & <em>kategori.</em></h1><AdminRoomManager /></main></>;
}
