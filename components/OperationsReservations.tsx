"use client";

import { useEffect, useMemo, useState } from "react";
import { roomTypeLabel } from "@/lib/labels";

type Reservation = { id: number; check_in: string; check_out: string; guests: number; total_amount: number; status: string; service_status: string | null; guest_name: string; guest_email: string; guest_phone: string | null; room_number: string; room_type: string; payment_status: string | null; provider: string | null; can_check_in: number | boolean };
const reservationStatusLabels: Record<string, string> = {
  pending_payment: "Menunggu pembayaran",
  confirmed: "Terkonfirmasi",
  checked_in: "Sedang menginap",
  checked_out: "Sudah check-out",
  cancelled: "Dibatalkan",
  expired: "Kedaluwarsa",
};
const paymentStatusLabels: Record<string, string> = {
  pending: "Menunggu",
  paid: "Lunas",
  failed: "Gagal",
  expired: "Kedaluwarsa",
  refunded: "Dikembalikan",
};
const providerLabels: Record<string, string> = { offline_demo: "Simulasi offline", midtrans: "Midtrans" };
export default function OperationsReservations({ actions = false }: { actions?: boolean }) {
  const [rows, setRows] = useState<Reservation[]>([]);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [busyReservationId, setBusyReservationId] = useState<number | null>(null);
  const filteredRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id-ID");
    if (!term) return rows;
    return rows.filter((reservation) =>
      [
        String(reservation.id),
        reservation.guest_name,
        reservation.guest_email,
        reservation.guest_phone || "",
        reservation.room_number,
      ].some((value) => value.toLocaleLowerCase("id-ID").includes(term)),
    );
  }, [rows, search]);
  async function load() {
    const response = await fetch("/api/admin/reservations");
    const result = await response.json() as Reservation[] | { error: string };
    if (!response.ok || !Array.isArray(result)) throw new Error("error" in result ? result.error : "Tidak dapat memuat reservasi.");
    setRows(result);
  }
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(load).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : "Tidak dapat memuat reservasi.");
    });
    return () => { active = false; };
  }, []);
  async function update(reservation: Reservation, action: string) {
    if (action === "check_in" && !window.confirm(`Pastikan identitas ${reservation.guest_name} sudah dicocokkan dengan reservasi dan dokumen tamu. Lanjutkan check-in?`)) return;
    setBusyReservationId(reservation.id);
    setMessage("");
    try {
      const response = await fetch(`/api/staff/reservations/${reservation.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action === "check_in" ? { action, identityVerified: true } : { action }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Tidak dapat memperbarui reservasi.");
      setMessage("Reservasi berhasil diperbarui.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tidak dapat memperbarui reservasi.");
    } finally {
      setBusyReservationId(null);
    }
  }
  const amount = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
  return <div>
    <div className="mb-5 border border-forest/10 bg-white p-5 shadow-sm">
      <label htmlFor="reservation-search" className="block text-sm font-medium text-forest">Cari reservasi untuk check-in / check-out</label>
      <input id="reservation-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Masukkan kode reservasi, nama, email, telepon, atau nomor kamar" autoComplete="off" className="mt-2 w-full border-b border-forest/20 bg-transparent px-1 py-3 outline-none focus:border-gold" />
      <p className="mt-2 text-xs text-taupe">Gunakan ID reservasi yang ditampilkan sebagai kode konfirmasi. {filteredRows.length} dari {rows.length} reservasi ditampilkan.</p>
    </div>
    <p role="status" className="mb-4">{message}</p>
    <div className="overflow-x-auto bg-white shadow-lg"><table className="w-full min-w-[980px] text-left text-sm"><thead className="border-b bg-beige"><tr>{["Kode", "Tamu", "Kamar", "Masa inap", "Total", "Reservasi", "Pembayaran", "Operasional"].map((v) => <th key={v} className="p-4">{v}</th>)}</tr></thead><tbody>
    {filteredRows.map((r) => <tr key={r.id} className="border-b border-walnut/10 align-top"><td className="p-4 font-medium">#{r.id}</td><td className="p-4">{r.guest_name}<br /><span className="text-xs text-taupe">{r.guest_email}<br />{r.guest_phone || ""}</span></td><td className="p-4">{roomTypeLabel(r.room_type)}<br />#{r.room_number}</td><td className="p-4">{r.check_in}<br />sampai {r.check_out} · {r.guests} tamu</td><td className="p-4">{amount(r.total_amount)}</td><td className="p-4">{reservationStatusLabels[r.status] || r.status.replaceAll("_", " ")}</td><td className="p-4">{r.payment_status ? paymentStatusLabels[r.payment_status] || r.payment_status : "—"}<br /><span className="text-xs">{r.provider ? providerLabels[r.provider] || r.provider : ""}</span></td>
      <td className="space-y-2 p-4">{actions && r.status === "confirmed" && <><button disabled={!r.can_check_in || busyReservationId === r.id} title={!r.can_check_in ? "Pastikan tanggal menginap berlaku, pembayaran lunas, dan kamar siap." : undefined} className="block underline disabled:cursor-not-allowed disabled:text-taupe disabled:no-underline" onClick={() => void update(r, "check_in")}>{busyReservationId === r.id ? "Memproses…" : "Proses check-in"}</button>{!r.can_check_in && <span className="block max-w-36 text-xs text-taupe">Menunggu tanggal, pembayaran lunas, atau kamar siap</span>}</>}
        {actions && r.status === "checked_in" && <><button disabled={busyReservationId === r.id} className="block underline disabled:opacity-50" onClick={() => void update(r, "check_out")}>{busyReservationId === r.id ? "Memproses…" : "Proses check-out"}</button><button disabled={busyReservationId === r.id} className="block underline disabled:opacity-50" onClick={() => void update(r, "service")}>Catat permintaan layanan</button></>}
        {actions && r.service_status === "Service requested" && <button disabled={busyReservationId === r.id} className="block underline disabled:opacity-50" onClick={() => void update(r, "service_complete")}>Tandai layanan selesai</button>}
        {r.service_status && <span>{r.service_status === "Service requested" ? "Layanan diminta" : r.service_status === "Completed" ? "Layanan selesai" : r.service_status}</span>}</td></tr>)}
    {!filteredRows.length && <tr><td colSpan={8} className="p-4">{rows.length ? "Tidak ada reservasi yang cocok dengan pencarian." : "Belum ada reservasi."}</td></tr>}
  </tbody></table></div></div>;
}
