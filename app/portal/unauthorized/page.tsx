import Link from "next/link";
import AppHeader from "@/components/AppHeader";

export default function UnauthorizedPage() {
  return <><AppHeader staff /><main className="mx-auto max-w-3xl px-6 py-24"><h1 className="h2">Access not available.</h1><p className="my-8">Your account is not permitted to open that area of the hotel portal.</p><Link className="btn" href="/">Return to the hotel website</Link></main></>;
}
