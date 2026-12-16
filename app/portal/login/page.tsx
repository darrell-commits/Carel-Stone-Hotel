import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import AuthForm from "@/components/AuthForm";

export const metadata = {
  title: "Team Login",
  robots: { index: false, follow: false },
};

export default function PortalLoginPage() {
  return <><AppHeader staff /><main className="mx-auto grid min-h-[75vh] max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2">
    <div><p className="text-sm uppercase tracking-[.25em] text-gold">Internal hotel portal</p><h1 className="h2 mt-4">Care for every <em>detail.</em></h1><p className="mt-6 max-w-md leading-8">A separate sign-in for authorized administrators, front desk staff, and hotel management.</p></div>
    <section className="border border-forest/10 bg-white p-8 shadow-xl shadow-forest/5 md:p-12"><h2 className="mb-8 font-serif text-3xl">Team Login</h2><AuthForm mode="login" portal /><p className="mt-6 text-sm"><Link href="/login" className="underline">Guest Login</Link></p></section>
  </main></>;
}
