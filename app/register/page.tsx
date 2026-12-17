import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import AuthForm from "@/components/AuthForm";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error = "" } = await searchParams;
  const errorMessage = error === "invalid"
    ? "Periksa kembali nama, email, dan kata sandi Anda."
    : error === "exists"
      ? "Email tersebut sudah terdaftar. Silakan masuk."
      : error === "unavailable"
        ? "Akun belum dapat dibuat. Coba lagi nanti."
        : "";
  return <><AppHeader /><main className="mx-auto grid min-h-[75vh] max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2">
    <div><p className="text-sm uppercase tracking-[.25em] text-gold">Jadilah tamu kami</p><h1 className="h2 mt-4">Awali pengalaman <em>menginap yang berkesan.</em></h1><p className="mt-6 max-w-md leading-8">Buat akun tamu untuk memesan kamar dan mengelola seluruh reservasi Anda.</p></div>
    <section className="bg-white p-8 shadow-xl md:p-12"><h2 className="mb-8 font-serif text-3xl">Buat akun tamu</h2><AuthForm mode="register" initialError={errorMessage} /><p className="mt-6 text-sm">Sudah terdaftar? <Link href="/login" className="underline">Masuk</Link></p></section>
  </main></>;
}
