import Link from "next/link";
import { requireUser } from "@/lib/auth";
import AppHeader from "@/components/AppHeader";
import LogoutButton from "@/components/LogoutButton";

export const dynamic = "force-dynamic";
export default async function AccountPage() {
  const user = await requireUser();
  return <><AppHeader /><main className="mx-auto max-w-5xl px-6 py-16">
    <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-sm uppercase tracking-[.25em] text-gold">Guest account</p><h1 className="h2 mt-3">Welcome, {user.name}.</h1></div><LogoutButton /></div>
    <p className="my-8 max-w-2xl leading-8">Your Carel Stone stays and guest details, together in one place.</p>
    <div className="grid gap-5 md:grid-cols-3">
      <Link href="/account/reservations" className="bg-white p-7 shadow-lg"><span className="text-sm text-gold">YOUR STAYS</span><h2 className="mt-3 font-serif text-2xl">Reservations</h2><p className="mt-2">Review dates, payment, and booking status.</p></Link>
      <Link href="/account/profile" className="bg-white p-7 shadow-lg"><span className="text-sm text-gold">YOUR DETAILS</span><h2 className="mt-3 font-serif text-2xl">Guest profile</h2><p className="mt-2">Keep your contact information up to date.</p></Link>
      <Link href="/rooms" className="bg-white p-7 shadow-lg"><span className="text-sm text-gold">PLAN YOUR STAY</span><h2 className="mt-3 font-serif text-2xl">Explore rooms</h2><p className="mt-2">Find a room for your next visit.</p></Link>
    </div>
  </main></>;
}
