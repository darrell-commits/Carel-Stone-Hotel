import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";
import Brand from "@/components/Brand";

export default function PortalNav({ role }: { role: "admin" | "staff" | "manager" }) {
  const links = role === "admin"
    ? [["Ringkasan", "/portal/admin"], ["Reservasi", "/portal/admin/reservations"], ["Kamar", "/portal/admin/rooms"], ["Tata graha", "/portal/admin/housekeeping"], ["Pengguna", "/portal/admin/users"]]
    : role === "staff"
      ? [["Dashboard", "/portal/staff"], ["Reservasi", "/portal/staff/reservations"], ["Check-in", "/portal/staff/check-in"], ["Tamu Menginap", "/portal/staff/in-house"], ["Check-out", "/portal/staff/check-out"], ["Kesiapan Kamar", "/portal/staff/housekeeping"]]
      : [["Ringkasan", "/portal/manager"], ["Reservasi", "/portal/manager/reservations"], ["Laporan", "/portal/manager/reports"]];
  return <header className="border-b border-forest/10 bg-ivory"><nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-4">
    <div className="flex flex-wrap items-center gap-3"><Brand /><span className="border-l border-forest/20 pl-3 text-[.65rem] font-semibold uppercase tracking-[.2em] text-gold">Portal Tim</span></div>
    <div className="flex flex-wrap items-center gap-4 text-sm">{links.map(([label, href]) => <Link key={href} href={href} className="hover:text-forest">{label}</Link>)}<LogoutButton /></div>
  </nav></header>;
}
