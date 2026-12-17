"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Props = { roomId: number; capacity: number; nightlyRate: number; initialIn?: string; initialOut?: string };

export default function BookingForm({ roomId, capacity, nightlyRate, initialIn = "", initialOut = "" }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [checkIn, setCheckIn] = useState(initialIn);
  const [checkOut, setCheckOut] = useState(initialOut);
  const [reservationId, setReservationId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const payload = {
      roomId,
      checkIn: String(data.get("checkIn")),
      checkOut: String(data.get("checkOut")),
      guests: Number(data.get("guests")),
    };
    try {
      const response = await fetch("/api/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const reservation = await response.json() as { id?: number; total?: number; error?: string };
      if (response.status === 401) {
        const next = `/rooms/${roomId}?checkIn=${encodeURIComponent(payload.checkIn)}&checkOut=${encodeURIComponent(payload.checkOut)}&guests=${payload.guests}`;
        router.push(`/login?next=${encodeURIComponent(next)}`);
        return;
      }
      if (!response.ok || !reservation.id) throw new Error(reservation.error || "Kamar ini tidak dapat dipesan.");
      setReservationId(reservation.id);
      setMessage(`Reservasi dibuat. Total biaya menginap: ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(reservation.total || 0)}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Reservasi tidak dapat dibuat.");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-2 w-full border-b border-forest/20 bg-transparent py-2 outline-none focus:border-gold";
  const now = new Date();
  const minDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const nights = checkIn && checkOut ? Math.max(0, (Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000) : 0;
  return (
    <div className="border border-forest/10 bg-white p-6 shadow-lg shadow-forest/5">
      <p className="font-serif text-2xl">{new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(nightlyRate)} <span className="font-sans text-sm">/ malam</span></p>
      {nights > 0 && <p className="mt-1 text-sm text-taupe">{nights} malam · perkiraan {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(nightlyRate * nights)}</p>}
      <form className="mt-5 space-y-4" onSubmit={book}>
        <label className="block text-sm">Check-in<input name="checkIn" type="date" required min={minDate} value={checkIn} disabled={Boolean(reservationId)} onChange={(event) => { setCheckIn(event.target.value); if (event.target.value >= checkOut) setCheckOut(""); }} className={field} /></label>
        <label className="block text-sm">Check-out<input name="checkOut" type="date" required min={checkIn || minDate} value={checkOut} disabled={Boolean(reservationId)} onChange={(event) => setCheckOut(event.target.value)} className={field} /></label>
        <label className="block text-sm">Jumlah tamu<input name="guests" type="number" min={1} max={capacity} defaultValue={Math.min(2, capacity)} required disabled={Boolean(reservationId)} className={field} /></label>
        {!reservationId && <button className="btn w-full" disabled={busy}>{busy ? "Memeriksa…" : "Pesan kamar ini"}</button>}
      </form>
      {reservationId && <button className="btn mt-4 w-full" onClick={() => router.push(`/payment/${reservationId}`)}>Lanjutkan ke pembayaran</button>}
      <p role="status" className="mt-4 text-sm">{message}</p>
    </div>
  );
}
