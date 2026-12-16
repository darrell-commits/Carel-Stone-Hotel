import AdminUsers from "@/components/AdminUsers";
import AppHeader from "@/components/PortalNav";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function AdminUsersPage() {
  await requireRole(["admin"]);
  return <><AppHeader role="admin" /><main className="mx-auto max-w-7xl px-6 py-14"><p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Administrasi</p><h1 className="h2 my-4">Pengguna & akses.</h1><p className="mb-8 max-w-2xl leading-7 text-walnut/80">Buat akun tim, tetapkan peran yang sesuai, dan nonaktifkan akses bila diperlukan. Kata sandi tidak pernah ditampilkan.</p><AdminUsers /></main></>;
}
