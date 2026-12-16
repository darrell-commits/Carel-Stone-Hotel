import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import AuthForm from "@/components/AuthForm";

export default function RegisterPage() {
  return <><AppHeader /><main className="mx-auto grid min-h-[75vh] max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2">
    <div><p className="text-sm uppercase tracking-[.25em] text-gold">Become our guest</p><h1 className="h2 mt-4">Make room for <em>beautiful stays.</em></h1><p className="mt-6 max-w-md leading-8">Create your guest account to book rooms and keep your reservations together.</p></div>
    <section className="bg-white p-8 shadow-xl md:p-12"><h2 className="mb-8 font-serif text-3xl">Create your account</h2><AuthForm mode="register" /><p className="mt-6 text-sm">Already registered? <Link href="/login" className="underline">Sign in</Link></p></section>
  </main></>;
}
