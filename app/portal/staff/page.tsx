import Link from "next/link";
import { BedDouble, CalendarCheck, CalendarClock, LogIn, LogOut, UsersRound, Wrench } from "lucide-react";
import type { RowDataPacket } from "mysql2";
import AppHeader from "@/components/PortalNav";
import { requireRole } from "@/lib/auth";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";
type CountRow = RowDataPacket & { total: number | string };
type TodayRow = RowDataPacket & { arrivals: number | string; departures: number | string; in_house: number | string };

export default async function StaffPage() {
  await requireRole(["staff"]);
  const [[todayRows], [roomRows]] = await Promise.all([
    pool.execute<TodayRow[]>(
      `SELECT
      COUNT(CASE WHEN status='confirmed' AND check_in=CURDATE() THEN 1 END) AS arrivals,
      COUNT(CASE WHEN status='checked_in' AND check_out=CURDATE() THEN 1 END) AS departures,
      COUNT(CASE WHEN status='checked_in' THEN 1 END) AS in_house
       FROM reservations`,
    ),
    pool.execute<CountRow[]>(
      `SELECT COUNT(*) AS total FROM rooms r
       WHERE r.status='available' AND r.housekeeping_status='ready'
       AND NOT EXISTS (
         SELECT 1 FROM reservations b WHERE b.room_id=r.id
         AND b.check_in <= CURDATE() AND b.check_out > CURDATE()
         AND (b.status IN ('confirmed','checked_in')
           OR (b.status='pending_payment' AND b.created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)))
       )`,
    ),
  ]);
  const today = todayRows[0] || { arrivals: 0, departures: 0, in_house: 0 };
  const metricValue = (value: number | string) => Number(value || 0);
  const metrics = [
    { label: "Kedatangan hari ini", value: metricValue(today.arrivals), icon: CalendarCheck },
    { label: "Keberangkatan hari ini", value: metricValue(today.departures), icon: CalendarClock },
    { label: "Tamu sedang menginap", value: metricValue(today.in_house), icon: UsersRound },
    { label: "Kamar tersedia hari ini", value: metricValue(roomRows[0]?.total || 0), icon: BedDouble },
  ];
  const tasks = [
    { title: "Reservasi", detail: "Cari pemesanan atau daftarkan tamu walk-in beserta pembayaran.", href: "/portal/staff/reservations", icon: CalendarCheck, action: "Buka reservasi" },
    { title: "Check-in", detail: "Cocokkan identitas, lunasi tagihan, lalu serahkan kamar siap.", href: "/portal/staff/check-in", icon: LogIn, action: "Proses kedatangan" },
    { title: "Tamu menginap", detail: "Lihat tamu aktif, kamar, dan tanggal kepulangan.", href: "/portal/staff/in-house", icon: UsersRound, action: "Lihat tamu" },
    { title: "Check-out", detail: "Periksa tagihan, catat pembayaran, lalu proses kepulangan.", href: "/portal/staff/check-out", icon: LogOut, action: "Proses kepulangan" },
    { title: "Kesiapan kamar", detail: "Lanjutkan pembersihan kamar hingga siap digunakan kembali.", href: "/portal/staff/housekeeping", icon: Wrench, action: "Atur status kamar" },
  ];

  return (
    <>
      <AppHeader role="staff" />
      <main className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Operasional resepsionis</p>
        <h1 className="h2 my-4">Meja layanan tamu.</h1>
        <p className="mb-8 max-w-3xl leading-7 text-walnut/80">Pantau kegiatan hari ini dan lanjutkan setiap proses melalui alur kerja yang sesuai—mulai dari reservasi dan pembayaran hingga kamar siap untuk tamu berikutnya.</p>

        <section aria-label="Ringkasan operasional hari ini" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(({ label, value, icon: Icon }) => (
            <article key={label} className="flex items-start justify-between border border-forest/10 bg-white p-6 shadow-sm">
              <div><p className="text-sm text-taupe">{label}</p><p className="mt-3 font-serif text-4xl text-forest">{value}</p></div>
              <Icon aria-hidden="true" size={22} strokeWidth={1.6} className="text-gold" />
            </article>
          ))}
        </section>

        <section className="mt-12">
          <div className="mb-5"><p className="text-xs font-semibold uppercase tracking-[.22em] text-gold">Alur kerja</p><h2 className="mt-2 font-serif text-3xl">Pilih tugas resepsionis</h2></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tasks.map(({ title, detail, href, icon: Icon, action }) => (
              <Link key={href} href={href} className="group border border-forest/10 bg-white p-6 shadow-sm transition hover:border-gold hover:shadow-md">
                <span className="flex size-10 items-center justify-center bg-beige text-forest"><Icon aria-hidden="true" size={20} strokeWidth={1.6} /></span>
                <h3 className="mt-4 font-serif text-2xl">{title}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-taupe">{detail}</p>
                <p className="mt-4 text-sm text-forest underline underline-offset-4">{action} →</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
