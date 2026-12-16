import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import AuthForm from "@/components/AuthForm";

export const dynamic = "force-dynamic";
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  return <><AppHeader /><main className="mx-auto grid min-h-[75vh] max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2">
    <div><p className="text-sm uppercase tracking-[.25em] text-gold">A welcome back</p><h1 className="h2 mt-4">Your stay, <em>continued.</em></h1><p className="mt-6 max-w-md leading-8">Sign in to manage reservations, arrange your next stay, and keep the details of your visit close at hand.</p></div>
    <section className="border border-forest/10 bg-white p-8 shadow-xl shadow-forest/5 md:p-12"><h2 className="mb-8 font-serif text-3xl">Guest Login</h2><AuthForm mode="login" nextPath={next} /><p className="mt-6 text-sm">New to Carel Stone? <Link href="/register" className="underline">Create an account</Link></p></section>
  </main></>;
}
