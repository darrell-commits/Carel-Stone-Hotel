import Link from "next/link";
import Brand from "@/components/Brand";

export default function AppHeader({ staff = false }: { staff?: boolean }) {
  return (
    <header className="border-b border-forest/10 bg-ivory">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-6 py-4">
        <Brand />
        <div className="flex flex-wrap items-center justify-end gap-4 text-sm">
          <Link href="/rooms" className="hover:text-gold">Rooms</Link>
          <Link href={staff ? "/portal/login" : "/account"} className="hover:text-gold">{staff ? "Team Login" : "My account"}</Link>
        </div>
      </nav>
    </header>
  );
}
