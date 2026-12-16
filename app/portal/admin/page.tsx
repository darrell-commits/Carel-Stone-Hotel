import Link from "next/link";
import {
  ArrowUpRight,
  BedDouble,
  CalendarCheck,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  Sparkles,
  UsersRound,
} from "lucide-react";
import type { RowDataPacket } from "mysql2";
import AppHeader from "@/components/PortalNav";
import { requireRole } from "@/lib/auth";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";
type OperationsRow = RowDataPacket & {
  today: string;
  arrivals: number | string;
  departures: number | string;
  in_house: number | string;
  service_requests: number | string;
};
type RoomRow = RowDataPacket & {
  ready: number | string;
  needs_cleaning: number | string;
  cleaning: number | string;
  maintenance: number | string;
};
type SummaryRow = RowDataPacket & { total: number | string };

const number = (value: number | string) => Number(value || 0);
const currency = (value: number | string) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(number(value));

export default async function AdminPage() {
  await requireRole(["admin"]);
  const [[operationsRows], [roomRows], [guestRows], [teamRows], [reservationRows], [revenueRows]] = await Promise.all([
    pool.execute<OperationsRow[]>(
      `SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today,
        COUNT(CASE WHEN status='confirmed' AND check_in=CURDATE() THEN 1 END) AS arrivals,
        COUNT(CASE WHEN status='checked_in' AND check_out=CURDATE() THEN 1 END) AS departures,
        COUNT(CASE WHEN status='checked_in' THEN 1 END) AS in_house,
        COUNT(CASE WHEN service_status='Service requested' AND status IN ('confirmed','checked_in') THEN 1 END) AS service_requests
       FROM reservations`,
    ),
    pool.execute<RoomRow[]>(
      `SELECT
        COUNT(CASE WHEN status='available' AND housekeeping_status='ready' THEN 1 END) AS ready,
        COUNT(CASE WHEN housekeeping_status='needs_cleaning' THEN 1 END) AS needs_cleaning,
        COUNT(CASE WHEN housekeeping_status='cleaning' THEN 1 END) AS cleaning,
        COUNT(CASE WHEN status='maintenance' THEN 1 END) AS maintenance
       FROM rooms WHERE status <> 'inactive'`,
    ),
    pool.execute<SummaryRow[]>("SELECT COUNT(*) AS total FROM users WHERE role='user'"),
    pool.execute<SummaryRow[]>("SELECT COUNT(*) AS total FROM users WHERE role <> 'user' AND is_active=TRUE"),
    pool.execute<SummaryRow[]>("SELECT COUNT(*) AS total FROM reservations WHERE status IN ('confirmed','checked_in')"),
    pool.execute<SummaryRow[]>(
      "SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE status='paid' AND paid_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')",
    ),
  ]);
  const operations = operationsRows[0];
  const rooms = roomRows[0];
  const dateLabel = new Date(`${operations.today}T00:00:00.000Z`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const metrics = [
    { label: "Tamu tiba hari ini", value: number(operations.arrivals), icon: CalendarCheck },
    { label: "Tamu berangkat hari ini", value: number(operations.departures), icon: CalendarClock },
    { label: "Tamu sedang menginap", value: number(operations.in_house), icon: UsersRound },
    { label: "Kamar siap", value: number(rooms.ready), icon: BedDouble },
  ];
  const priorities = [
    {
      label: "Kedatangan tamu",
      detail: "Periksa reservasi hari ini dan proses check-in yang memenuhi syarat.",
      count: number(operations.arrivals),
      icon: CalendarCheck,
      href: "/portal/admin/reservations",
      action: "Buka reservasi",
    },
    {
      label: "Keberangkatan tamu",
      detail: "Proses check-out tamu; status kamar akan berubah menjadi perlu dibersihkan.",
      count: number(operations.departures),
      icon: CalendarClock,
      href: "/portal/admin/reservations",
      action: "Buka reservasi",
    },
    {
      label: "Permintaan layanan tamu",
      detail: "Pantau permintaan tamu dan tandai selesai setelah ditangani.",
      count: number(operations.service_requests),
      icon: Sparkles,
      href: "/portal/admin/reservations",
      action: "Tinjau permintaan",
    },
  ];
  const workspaces = [
    { title: "Reservasi & pembayaran", detail: "Kelola masa inap, check-in/out, status pembayaran, dan permintaan layanan.", href: "/portal/admin/reservations", icon: ClipboardCheck },
    { title: "Kamar & katalog", detail: "Kelola inventaris kamar, harga, tipe kamar, dan status perawatan.", href: "/portal/admin/rooms", icon: BedDouble },
    { title: "Tata graha", detail: "Pantau proses pembersihan dan tandai kamar siap untuk tamu berikutnya.", href: "/portal/admin/housekeeping", icon: Sparkles },
    { title: "Pengguna & akses", detail: "Buat akun tim, atur peran, dan kelola akses tamu.", href: "/portal/admin/users", icon: UsersRound },
  ];

  return (
    <>
      <AppHeader role="admin" />
      <main className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <div className="flex flex-col justify-between gap-5 border-b border-forest/10 pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Administrasi · Operasional hotel</p>
            <h1 className="h2 my-3">Operasional hotel, <em>lebih tertata.</em></h1>
            <p className="max-w-2xl leading-7 text-walnut/80">Pusat kerja tim untuk melihat tugas hari ini, menangani prioritas, dan mengelola seluruh bagian hotel dari satu tempat.</p>
          </div>
          <p className="shrink-0 text-sm text-taupe">{dateLabel}</p>
        </div>

        <section aria-label="Ringkasan hotel hari ini" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(({ label, value, icon: Icon }) => (
            <article key={label} className="flex items-start justify-between border border-forest/10 bg-white p-5 shadow-sm">
              <div><p className="text-sm text-taupe">{label}</p><p className="mt-2 font-serif text-4xl text-forest">{value}</p></div>
              <Icon aria-hidden="true" className="text-gold" size={22} strokeWidth={1.6} />
            </article>
          ))}
        </section>

        <section className="mt-12">
          <div className="mb-5 flex items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[.22em] text-gold">Antrean tindakan</p><h2 className="mt-2 font-serif text-3xl">Prioritas hari ini</h2></div>
          <Link href="/portal/admin/reservations" className="hidden items-center gap-1 text-sm underline underline-offset-4 sm:flex">Semua reservasi <ArrowUpRight size={15} /></Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {priorities.map(({ label, detail, count, icon: Icon, href, action }) => (
              <article key={label} className="flex flex-col border border-forest/10 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>                  <p className="text-xs font-semibold uppercase tracking-[.18em] text-gold">Perlu ditangani</p><h3 className="mt-2 font-serif text-2xl">{label}</h3></div>
                  <Icon aria-hidden="true" className="mt-1 text-forest" size={22} strokeWidth={1.6} />
                </div>
                <p className="mt-3 min-h-12 text-sm leading-6 text-taupe">{detail}</p>
                <div className="mt-5 flex items-end justify-between gap-4 border-t border-forest/10 pt-4">
                  <p><span className="font-serif text-3xl text-forest">{count}</span><span className="ml-2 text-sm text-taupe">perlu ditinjau</span></p>
                  <Link href={href} className="inline-flex items-center gap-1 text-sm text-forest underline underline-offset-4">{action}<ArrowUpRight size={14} /></Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-12 grid gap-8 xl:grid-cols-[.8fr_1.2fr]">
          <article className="border border-forest/10 bg-forest p-6 text-ivory md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[.22em] text-gold">Kesiapan kamar</p>
            <h2 className="mt-2 font-serif text-3xl">Pastikan kamar selalu siap.</h2>
            <p className="mt-3 text-sm leading-6 text-ivory/75">Perbarui status pembersihan setelah check-out dan pastikan kamar siap sebelum kedatangan berikutnya.</p>
            <div className="mt-7 grid grid-cols-2 gap-3">
              {[
                ["Siap", number(rooms.ready)],
                ["Perlu dibersihkan", number(rooms.needs_cleaning)],
                ["Sedang dibersihkan", number(rooms.cleaning)],
                ["Dalam perawatan", number(rooms.maintenance)],
              ].map(([label, total]) => (
                <div key={label} className="border border-ivory/15 bg-ivory/5 p-4">
                  <p className="text-xs text-ivory/70">{label}</p><p className="mt-1 font-serif text-2xl">{total}</p>
                </div>
              ))}
            </div>
            <Link href="/portal/admin/housekeeping" className="mt-6 inline-flex items-center gap-2 text-sm underline underline-offset-4">Buka tata graha <ArrowUpRight size={15} /></Link>
          </article>

          <div>
            <div className="mb-5"><p className="text-xs font-semibold uppercase tracking-[.22em] text-gold">Ruang kerja</p><h2 className="mt-2 font-serif text-3xl">Kelola hotel</h2></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {workspaces.map(({ title, detail, href, icon: Icon }) => (
                <Link key={href} href={href} className="group border border-forest/10 bg-white p-5 shadow-sm transition hover:border-gold hover:shadow-md">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-10 items-center justify-center bg-beige text-forest"><Icon aria-hidden="true" size={20} strokeWidth={1.6} /></span>
                    <ArrowUpRight aria-hidden="true" className="text-taupe transition group-hover:text-forest" size={17} />
                  </div>
                  <h3 className="mt-4 font-serif text-xl">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-taupe">{detail}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-12 border-t border-forest/10 pt-8">
          <div className="mb-5"><p className="text-xs font-semibold uppercase tracking-[.22em] text-gold">Ringkasan bisnis</p><h2 className="mt-2 font-serif text-3xl">Angka penting</h2></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Reservasi aktif", number(reservationRows[0]?.total)],
              ["Akun tamu", number(guestRows[0]?.total)],
              ["Akun tim aktif", number(teamRows[0]?.total)],
              ["Pendapatan lunas bulan ini", currency(revenueRows[0]?.total || 0)],
            ].map(([label, value]) => (
              <article key={label} className="border border-forest/10 bg-white p-5">
                <p className="text-sm text-taupe">{label}</p><p className="mt-2 font-serif text-2xl text-forest">{value}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-taupe"><CreditCard size={14} /> Pendapatan dihitung dari pembayaran berstatus lunas sejak awal bulan ini.</p>
        </section>
      </main>
    </>
  );
}
