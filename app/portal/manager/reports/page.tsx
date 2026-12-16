import type { RowDataPacket } from "mysql2";
import AppHeader from "@/components/PortalNav";
import { requireRole } from "@/lib/auth";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";
type Total = RowDataPacket & { total: number | string };
const money = (value: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const isDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export default async function ManagerReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireRole(["manager"]);
  const query = await searchParams;
  const [todayRows] = await pool.execute<(RowDataPacket & { today: string })[]>(
    "SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today",
  );
  const today = todayRows[0].today;
  const monthStart = `${today.slice(0, 7)}-01`;
  const from = query.from && isDate(query.from) ? query.from : monthStart;
  const to = query.to && isDate(query.to) ? query.to : today;
  const validRange = from <= to;
  const [[stayRows], [paymentRows], [roomRows], [statusRows], [guestRows]] = await Promise.all([
    pool.execute<Total[]>(
      validRange ? "SELECT COUNT(*) AS total FROM reservations WHERE check_in BETWEEN ? AND ?" : "SELECT 0 AS total",
      validRange ? [from, to] : [],
    ),
    pool.execute<Total[]>(
      validRange
        ? "SELECT COALESCE(SUM(amount),0) AS total FROM payments WHERE status='paid' AND DATE(paid_at) BETWEEN ? AND ?"
        : "SELECT 0 AS total",
      validRange ? [from, to] : [],
    ),
    pool.execute<Total[]>("SELECT COUNT(*) AS total FROM rooms WHERE status='available' AND housekeeping_status='ready'"),
    pool.execute<(RowDataPacket & { status: string; total: number | string })[]>(
      validRange
        ? "SELECT status, COUNT(*) AS total FROM reservations WHERE check_in BETWEEN ? AND ? GROUP BY status ORDER BY status"
        : "SELECT status, 0 AS total FROM reservations WHERE 1=0",
      validRange ? [from, to] : [],
    ),
    pool.execute<Total[]>(
      validRange
        ? "SELECT COALESCE(SUM(guests),0) AS total FROM reservations WHERE check_in BETWEEN ? AND ? AND status IN ('confirmed','checked_in','checked_out')"
        : "SELECT 0 AS total",
      validRange ? [from, to] : [],
    ),
  ]);
  const value = (rows: Total[]) => Number(rows[0]?.total || 0);

  return (
    <>
      <AppHeader role="manager" />
      <main className="mx-auto max-w-7xl px-6 py-14">
        <p className="text-xs font-semibold uppercase tracking-[.25em] text-gold">Operations & finance</p>
        <h1 className="h2 my-4">Hotel reports.</h1>
        <p className="mb-8 max-w-2xl leading-7 text-walnut/80">Review stays by arrival date and revenue by payment confirmation date. All results are read from MySQL.</p>
        <form className="mb-8 grid gap-4 border border-forest/10 bg-white p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-sm">From<input type="date" name="from" defaultValue={from} required className="mt-2 block w-full border-b border-forest/20 bg-transparent py-2" /></label>
          <label className="text-sm">To<input type="date" name="to" defaultValue={to} required className="mt-2 block w-full border-b border-forest/20 bg-transparent py-2" /></label>
          <button className="btn">Run report</button>
        </form>
        {!validRange && <p role="alert" className="mb-6 text-sm text-red-800">The start date must be on or before the end date.</p>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[["Arrivals in period", value(stayRows)], ["Guests in period", value(guestRows)], ["Paid revenue", money(value(paymentRows))], ["Rooms ready now", value(roomRows)]].map(([label, total]) => (
            <article key={label} className="border border-forest/10 bg-white p-6 shadow-sm"><p className="text-sm text-taupe">{label}</p><p className="mt-3 font-serif text-3xl text-forest">{total}</p></article>
          ))}
        </div>
        <section className="mt-10 max-w-2xl">
          <h2 className="mb-4 font-serif text-3xl">Arrivals by reservation status</h2>
          <div className="overflow-x-auto border border-forest/10 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-beige"><tr><th className="p-4">Status</th><th className="p-4">Reservations</th></tr></thead>
              <tbody>
                {statusRows.map((row) => <tr key={row.status} className="border-b border-forest/10"><td className="p-4 capitalize">{row.status.replaceAll("_", " ")}</td><td className="p-4">{Number(row.total)}</td></tr>)}
                {!statusRows.length && <tr><td className="p-4" colSpan={2}>No arrivals in this period.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-taupe">Date range: {from} through {to}. A reservation is counted on its check-in date.</p>
        </section>
      </main>
    </>
  );
}
