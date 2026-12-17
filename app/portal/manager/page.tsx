import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import AppHeader from "@/components/PortalNav";
import { requireRole } from "@/lib/auth";
import { pool } from "@/lib/db";
import { reservationStatusLabel } from "@/lib/labels";

export const dynamic = "force-dynamic";
type Metric = RowDataPacket & { total: number | string };

export default async function ManagerPage() {
  await requireRole(["manager"]);
  const [[roomRows], [activeRows], [revenueRows], [todayRows]] = await Promise.all([
    pool.execute<Metric[]>("SELECT COUNT(*) AS total FROM rooms WHERE status='available' AND housekeeping_status='ready'"),
    pool.execute<Metric[]>("SELECT COUNT(*) AS total FROM reservations WHERE status IN ('confirmed','checked_in') OR (status='pending_payment' AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE))"),
    pool.execute<Metric[]>("SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE status='paid' AND paid_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')"),
    pool.execute<Metric[]>("SELECT COUNT(*) AS total FROM reservations WHERE created_at >= CURDATE()"),
  ]);
  const value = (metric: Metric[]) => Number(metric[0]?.total || 0);
  const [recent] = await pool.execute<(RowDataPacket & { guest_name: string; room_number: string; check_in: string; check_out: string; status: string })[]>(
    `SELECT u.name AS guest_name, r.room_number, b.check_in, b.check_out, b.status
     FROM reservations b JOIN users u ON u.id=b.user_id JOIN rooms r ON r.id=b.room_id
     ORDER BY b.created_at DESC LIMIT 8`,
  );
  const stats: [string, string | number][] = [
    ["Kamar siap", value(roomRows)],
    ["Reservasi aktif", value(activeRows)],
    ["Pendapatan bulan ini", new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value(revenueRows))],
    ["Pemesanan hari ini", value(todayRows)],
  ];

  return (
    <>
      <AppHeader role="manager" />
      <main className="mx-auto max-w-7xl px-6 py-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Ringkasan manajemen</p>
        <h1 className="h2 my-4">Gambaran hotel.</h1>
        <p className="mb-9 max-w-2xl leading-7 text-walnut/80">Pantau kesiapan kamar, masa inap aktif, pemesanan, dan pendapatan terkonfirmasi dari basis data hotel.</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(([label, total]) => <article key={label} className="border border-forest/10 bg-white p-6 shadow-sm"><p className="text-sm text-taupe">{label}</p><p className="mt-3 font-serif text-3xl text-forest">{total}</p></article>)}
        </div>
        <div className="mt-9"><Link href="/portal/manager/reports" className="btn">Buka laporan operasional</Link></div>
        <div className="mt-12 flex items-center justify-between"><h2 className="font-serif text-3xl">Reservasi terbaru</h2><Link href="/portal/manager/reservations" className="border-b border-forest pb-1 text-sm">Lihat semua</Link></div>
        <div className="mt-5 overflow-x-auto border border-forest/10 bg-white shadow-sm">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="border-b border-forest/10 bg-beige"><tr>{["Tamu", "Kamar", "Check-in", "Check-out", "Status"].map((heading) => <th key={heading} className="p-4 font-medium">{heading}</th>)}</tr></thead>
            <tbody>
              {recent.map((row, index) => <tr key={`${row.room_number}-${index}`} className="border-b border-forest/10"><td className="p-4">{row.guest_name}</td><td className="p-4">#{row.room_number}</td><td className="p-4">{row.check_in}</td><td className="p-4">{row.check_out}</td><td className="p-4">{reservationStatusLabel(row.status)}</td></tr>)}
              {!recent.length && <tr><td className="p-4" colSpan={5}>Belum ada reservasi.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-sm text-taupe">Pendapatan hanya mencakup pembayaran yang dikonfirmasi lunas pada bulan ini.</p>
      </main>
    </>
  );
}
