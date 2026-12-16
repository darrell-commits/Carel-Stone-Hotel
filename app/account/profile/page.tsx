import AppHeader from "@/components/AppHeader";
import { requireUser } from "@/lib/auth";
import ProfileForm from "@/components/ProfileForm";

export const dynamic = "force-dynamic";
export default async function ProfilePage() {
  const user = await requireUser();
  return <><AppHeader /><main className="mx-auto max-w-3xl px-6 py-16"><p className="text-sm uppercase tracking-[.25em] text-gold">Guest account</p><h1 className="h2 my-4">Your profile.</h1><ProfileForm name={user.name} email={user.email} phone={user.phone || ""} /></main></>;
}
