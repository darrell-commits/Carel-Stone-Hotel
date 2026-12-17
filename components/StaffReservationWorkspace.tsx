"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import WalkInReservationForm from "@/components/WalkInReservationForm";
import { roomTypeLabel } from "@/lib/labels";

type WorkspaceMode = "reservations" | "check-in" | "in-house" | "check-out";
type Reservation = {
  id: number;
  check_in: string;
  check_out: string;
  guests: number;
  total_amount: number | string;
  paid_amount: number | string;
  status: string;
  service_status: string | null;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  room_number: string;
  room_type: string;
  payment_status: string | null;
  provider: string | null;
  payment_type: string | null;
  can_check_in: number | boolean;
  arrival_due: number | boolean;
};

const reservationStatus: Record<string, string> = {
  pending_payment: "Menunggu pembayaran",
  confirmed: "Terkonfirmasi",
  checked_in: "Sedang menginap",
  checked_out: "Sudah check-out",
  cancelled: "Dibatalkan",
  expired: "Kedaluwarsa",
};
const paymentMethods = [
  ["cash", "Tunai"],
  ["card", "Kartu"],
  ["bank_transfer", "Transfer bank"],
  ["other", "Lainnya"],
] as const;
const paymentMethodLabels: Record<string, string> = {
  cash: "Tunai",
  card: "Kartu",
  bank_transfer: "Transfer bank",
  other: "Lainnya",
};
const money = (value: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default function StaffReservationWorkspace({ mode, today }: { mode: WorkspaceMode; today?: string }) {
  const [rows, setRows] = useState<Reservation[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [verified, setVerified] = useState<Record<number, boolean>>({});

  const load = useCallback(async () => {
    const response = await fetch("/api/staff/reservations", { cache: "no-store" });
    const result = await response.json() as Reservation[] | { error: string };
    if (!response.ok || !Array.isArray(result)) {
      throw new Error("error" in result ? result.error : "Tidak dapat memuat reservasi.");
    }
    setRows(result);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(load).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : "Tidak dapat memuat reservasi.");
    });
    return () => { active = false; };
  }, [load]);

  const visibleRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("id-ID");
    return rows.filter((reservation) => {
      if (mode === "check-in" && (!(reservation.arrival_due) || !["pending_payment", "confirmed"].includes(reservation.status))) return false;
      if ((mode === "in-house" || mode === "check-out") && reservation.status !== "checked_in") return false;
      if (mode === "reservations" && statusFilter !== "all" && reservation.status !== statusFilter) return false;
      if (!term) return true;
      return [
        String(reservation.id),
        reservation.guest_name,
        reservation.guest_email,
        reservation.guest_phone || "",
        reservation.room_number,
      ].some((value) => value.toLocaleLowerCase("id-ID").includes(term));
    });
  }, [mode, rows, search, statusFilter]);

  async function update(reservation: Reservation, action: "check_in" | "check_out" | "collect_payment", data?: { amount: number; method: string }) {
    setBusyId(reservation.id);
    setMessage("");
    try {
      const body = action === "collect_payment"
        ? { action, ...data }
        : action === "check_in"
          ? { action, identityVerified: true }
          : { action };
      const response = await fetch(`/api/staff/reservations/${reservation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Tindakan tidak dapat diproses.");
      setVerified((current) => ({ ...current, [reservation.id]: false }));
      setMessage(action === "collect_payment" ? "Pembayaran berhasil dicatat." : action === "check_in" ? "Check-in berhasil diproses." : "Check-out berhasil diproses. Kamar masuk antrean pembersihan.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tindakan tidak dapat diproses.");
    } finally {
      setBusyId(null);
    }
  }

  async function collect(event: FormEvent<HTMLFormElement>, reservation: Reservation) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    await update(reservation, "collect_payment", {
      amount: Number(formData.get("amount")),
      method: String(formData.get("method")),
    });
  }

  const headings: Record<WorkspaceMode, { title: string; description: string }> = {
    reservations: { title: "Daftar reservasi", description: "Cari detail pemesanan, periksa status pembayaran, dan buat reservasi untuk tamu yang datang langsung." },
    "check-in": { title: "Verifikasi & check-in", description: "Cocokkan data dan identitas tamu, pastikan tagihan lunas serta kamar siap, lalu proses check-in." },
    "in-house": { title: "Tamu sedang menginap", description: "Pantau tamu aktif, nomor kamar, tanggal kepulangan, dan sisa tagihan." },
    "check-out": { title: "Pemeriksaan tagihan & check-out", description: "Periksa total tagihan dan pembayaran. Selesaikan sisa pembayaran sebelum check-out." },
  };
  const heading = headings[mode];

  return (
    <section>
      {mode === "reservations" && today && <WalkInReservationForm today={today} onCreated={load} />}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h2 className="font-serif text-3xl">{heading.title}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-taupe">{heading.description}</p></div>
        <button type="button" onClick={() => void load().catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Tidak dapat memuat reservasi."))} className="self-start border border-forest/20 px-4 py-2 text-sm hover:border-gold sm:self-auto">Muat ulang</button>
      </div>

      <div className="mb-5 grid gap-3 border border-forest/10 bg-white p-5 shadow-sm sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block text-sm font-medium text-forest">
          Cari berdasarkan kode reservasi, nama, email, telepon, atau nomor kamar
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Contoh: #105, nama tamu, atau nomor kamar" autoComplete="off" className="mt-2 w-full border-b border-forest/20 bg-transparent px-1 py-3 font-normal outline-none focus:border-gold" />
        </label>
        {mode === "reservations" && <label className="text-sm">Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-2 block w-full border-b border-forest/20 bg-transparent px-1 py-3 sm:min-w-52">
            <option value="all">Semua status</option>
            {Object.entries(reservationStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>}
        <p className="text-xs text-taupe sm:col-span-2">{visibleRows.length} reservasi ditampilkan.</p>
      </div>
      {message && <p role="status" className="mb-4 border border-forest/10 bg-white p-3 text-sm">{message}</p>}

      <div className="space-y-4">
        {visibleRows.map((reservation) => {
          const total = Number(reservation.total_amount);
          const paid = Number(reservation.paid_amount);
          const due = Math.max(0, total - paid);
          const canCheckIn = Boolean(reservation.can_check_in);
          const isBusy = busyId === reservation.id;
          return (
            <article key={reservation.id} className="border border-forest/10 bg-white p-5 shadow-sm md:p-6">
              <div className="flex flex-col gap-4 border-b border-forest/10 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[.18em] text-gold">Reservasi #{reservation.id}</p>
                  <h3 className="mt-1 font-serif text-2xl">{reservation.guest_name}</h3>
                  <p className="mt-1 text-sm text-taupe">{reservation.guest_email}{reservation.guest_phone ? ` · ${reservation.guest_phone}` : ""}</p>
                </div>
                <span className="w-fit rounded-full bg-beige px-3 py-1 text-xs">{reservationStatus[reservation.status] || reservation.status}</span>
              </div>

              <div className="grid gap-5 py-5 sm:grid-cols-2 lg:grid-cols-4">
                <div><p className="text-xs uppercase tracking-wide text-taupe">Kamar</p><p className="mt-1 font-medium">{roomTypeLabel(reservation.room_type)} · #{reservation.room_number}</p></div>
                <div><p className="text-xs uppercase tracking-wide text-taupe">Masa inap</p><p className="mt-1">{reservation.check_in} – {reservation.check_out}</p><p className="text-xs text-taupe">{reservation.guests} tamu</p></div>
                <div><p className="text-xs uppercase tracking-wide text-taupe">Total tagihan</p><p className="mt-1 font-medium">{money(total)}</p></div>
                <div><p className="text-xs uppercase tracking-wide text-taupe">Pembayaran</p><p className="mt-1">Dibayar {money(paid)}</p><p className={due > 0 ? "text-sm text-red-800" : "text-sm text-forest"}>{due > 0 ? `Sisa ${money(due)}` : "Lunas"}</p></div>
              </div>
              <p className="mb-4 text-xs text-taupe">
                Status pembayaran: {due === 0 ? "Lunas" : paid > 0 ? "Pembayaran sebagian" : reservation.payment_status === "pending" ? "Menunggu pembayaran" : "Belum dibayar"}
                {reservation.payment_type ? ` · Metode terakhir: ${paymentMethodLabels[reservation.payment_type] || reservation.payment_type}` : ""}
              </p>

              {reservation.service_status && <p className="mb-4 text-sm text-taupe">Permintaan layanan: {reservation.service_status === "Service requested" ? "Menunggu ditangani" : reservation.service_status === "Completed" ? "Selesai" : reservation.service_status}</p>}

              <div className="flex flex-col gap-4 border-t border-forest/10 pt-4">
                {mode === "check-in" && reservation.status === "confirmed" && (
                  <div className="space-y-3">
                    <label className="flex items-start gap-3 text-sm">
                      <input type="checkbox" checked={Boolean(verified[reservation.id])} onChange={(event) => setVerified((current) => ({ ...current, [reservation.id]: event.target.checked }))} className="mt-1 accent-forest" />
                      <span>Saya telah mencocokkan identitas tamu dengan nama dan data pada reservasi.</span>
                    </label>
                    {!canCheckIn && <p className="text-sm text-red-800">Check-in belum dapat diproses. Pastikan tanggal menginap berlaku, tagihan lunas, dan kamar siap.</p>}
                    <button type="button" disabled={!canCheckIn || !verified[reservation.id] || isBusy} onClick={() => void update(reservation, "check_in")} className="btn w-fit disabled:cursor-not-allowed disabled:opacity-50">{isBusy ? "Memproses…" : "Konfirmasi & proses check-in"}</button>
                  </div>
                )}

                {mode === "in-house" && <Link href="/portal/staff/check-out" className="w-fit text-sm text-forest underline underline-offset-4">Periksa tagihan & proses check-out</Link>}

                {mode === "check-out" && (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm">{due > 0 ? "Selesaikan sisa tagihan sebelum check-out." : "Tagihan lunas. Tamu dapat menyelesaikan check-out."}</p>
                    <button type="button" disabled={due > 0 || isBusy} onClick={() => void update(reservation, "check_out")} className="btn w-fit disabled:cursor-not-allowed disabled:opacity-50">{isBusy ? "Memproses…" : "Proses check-out"}</button>
                  </div>
                )}

                {due > 0 && ["pending_payment", "confirmed", "checked_in"].includes(reservation.status) && (mode === "reservations" || mode === "check-in" || mode === "check-out") && (
                  <form onSubmit={(event) => void collect(event, reservation)} className="grid gap-3 border-t border-forest/10 pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className="text-sm">Pembayaran diterima (IDR)
                      <input name="amount" type="number" min="1" max={due} step="1" defaultValue={due} required className="mt-2 w-full border-b border-forest/20 bg-transparent px-1 py-2" />
                    </label>
                    <label className="text-sm">Metode pembayaran
                      <select name="method" className="mt-2 w-full border-b border-forest/20 bg-transparent px-1 py-2">
                        {paymentMethods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </label>
                    <button type="submit" disabled={isBusy} className="border border-forest/30 px-4 py-2 text-sm hover:border-gold disabled:opacity-50">{isBusy ? "Menyimpan…" : "Catat pembayaran"}</button>
                  </form>
                )}

                {mode === "reservations" && reservation.status === "confirmed" && <Link href="/portal/staff/check-in" className="w-fit text-sm text-forest underline underline-offset-4">Buka alur check-in</Link>}
              </div>
            </article>
          );
        })}
        {!visibleRows.length && <div className="border border-forest/10 bg-white p-8 text-center text-sm text-taupe">{search ? "Tidak ada data yang cocok dengan pencarian." : mode === "check-in" ? "Tidak ada kedatangan yang perlu diproses saat ini." : mode === "in-house" || mode === "check-out" ? "Tidak ada tamu yang sedang menginap." : "Belum ada reservasi."}</div>}
      </div>
    </section>
  );
}
