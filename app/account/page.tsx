import Link from "next/link";
import { requireUser } from "@/lib/auth";
import AppHeader from "@/components/AppHeader";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";
export default async function AccountPage() {
  const user = await requireUser();
  return <><AppHeader /><main className="mx-auto max-w-5xl px-6 py-16">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-sm uppercase tracking-[.25em] text-gold">Akun tamu</p><h1 className="h2 mt-3">Selamat datang, {user.name}.</h1></div><LogoutButton /></div>
    <p className="my-8 max-w-2xl leading-8">Kelola masa inap dan detail tamu Carel Stone Anda dalam satu tempat.</p>
    <div className="grid gap-5 md:grid-cols-3">
      <Link href="/account/reservations" className="bg-white p-7 shadow-lg"><span className="text-sm text-gold">MASA INAP ANDA</span><h2 className="mt-3 font-serif text-2xl">Reservasi</h2><p className="mt-2">Periksa tanggal, pembayaran, dan status pemesanan.</p></Link>
      <Link href="/account/profile" className="bg-white p-7 shadow-lg"><span className="text-sm text-gold">DETAIL ANDA</span><h2 className="mt-3 font-serif text-2xl">Profil tamu</h2><p className="mt-2">Perbarui informasi kontak Anda.</p></Link>
      <Link href="/rooms" className="bg-white p-7 shadow-lg"><span className="text-sm text-gold">RENCANAKAN MASA INAP</span><h2 className="mt-3 font-serif text-2xl">Jelajahi kamar</h2><p className="mt-2">Temukan kamar untuk kunjungan berikutnya.</p></Link>
    </div>
  </main></>;
}
