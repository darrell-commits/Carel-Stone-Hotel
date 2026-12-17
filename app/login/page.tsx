import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import AuthForm from "@/components/AuthForm";

export const dynamic = "force-dynamic";
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = "", error = "" } = await searchParams;
  const errorMessage = error === "invalid"
    ? "Email atau kata sandi salah."
    : error === "portal"
      ? "Gunakan halaman masuk staf untuk akun tim."
      : error === "unavailable"
        ? "Layanan login sedang bermasalah. Coba lagi nanti."
        : "";
  return <><AppHeader /><main className="mx-auto grid min-h-[75vh] max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2">
    <div><p className="text-sm uppercase tracking-[.25em] text-gold">Selamat datang kembali</p><h1 className="h2 mt-4">Nikmati kembali <em>kenyamanan menginap.</em></h1><p className="mt-6 max-w-md leading-8">Masuk untuk mengelola reservasi, merencanakan kunjungan berikutnya, dan menyimpan detail perjalanan Anda.</p></div>
    <section className="border border-forest/10 bg-white p-8 shadow-xl shadow-forest/5 md:p-12"><h2 className="mb-8 font-serif text-3xl">Masuk Tamu</h2><AuthForm mode="login" nextPath={next} initialError={errorMessage} /><p className="mt-6 text-sm">Belum menjadi tamu Carel Stone? <Link href="/register" className="underline">Buat akun</Link></p></section>
  </main></>;
}
