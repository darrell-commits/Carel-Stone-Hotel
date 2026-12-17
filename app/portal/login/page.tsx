import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import AuthForm from "@/components/AuthForm";

export const metadata = {
  title: "Masuk Staf",
  robots: { index: false, follow: false },
};

export default async function PortalLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error = "" } = await searchParams;
  const errorMessage = error === "invalid"
    ? "Nama pengguna atau kata sandi salah."
    : error === "portal"
      ? "Gunakan halaman masuk tamu untuk akun tamu."
      : error === "unavailable"
        ? "Layanan login sedang bermasalah. Coba lagi nanti."
        : "";
  return <><AppHeader staff /><main className="mx-auto grid min-h-[75vh] max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2">
    <div><p className="text-sm uppercase tracking-[.25em] text-gold">Portal internal hotel</p><h1 className="h2 mt-4">Peduli pada setiap <em>detail.</em></h1><p className="mt-6 max-w-md leading-8">Halaman masuk khusus untuk administrator, staf resepsionis, dan manajemen hotel yang berwenang.</p></div>
    <section className="border border-forest/10 bg-white p-8 shadow-xl shadow-forest/5 md:p-12"><h2 className="mb-8 font-serif text-3xl">Masuk Staf</h2><AuthForm mode="login" portal initialError={errorMessage} /><p className="mt-6 text-sm"><Link href="/login" className="underline">Masuk sebagai tamu</Link></p></section>
  </main></>;
}
