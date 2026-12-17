"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { paymentStatusLabel, reservationStatusLabel, roomTypeLabel } from "@/lib/labels";

type Reservation = {
  id: number; check_in: string; check_out: string; guests: number; nights: number; total_amount: number;
  status: string; room_number: string; room_type: string; payment_id: number | null;
  payment_status: string | null; provider: string | null; provider_order_id: string | null;
};
export default function ReservationHistory() {
  const [items, setItems] = useState<Reservation[]>([]);
  const [error, setError] = useState("");
  async function load() {
    const response = await fetch("/api/reservations");
    const data = await response.json() as Reservation[] | { error: string };
    if (!response.ok || !Array.isArray(data)) throw new Error("error" in data ? data.error : "Reservasi tidak dapat dimuat.");
    setItems(data);
  }
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(load).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Reservasi tidak dapat dimuat.");
    });
    return () => { active = false; };
  }, []);

  const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
  return <div className="space-y-5">
    {error && <p role="alert" className="text-red-800">{error}</p>}
    {items.map((item) => <article key={item.id} className="grid gap-4 border border-walnut/15 bg-white p-6 md:grid-cols-[1fr_auto]">
      <div><p className="text-sm uppercase tracking-[.15em] text-gold">Reservasi #{item.id}</p><h2 className="mt-1 font-serif text-2xl">{roomTypeLabel(item.room_type)} · Kamar {item.room_number}</h2>
        <p className="mt-2">{item.check_in} — {item.check_out} · {item.nights} malam · {item.guests} tamu</p>
        <p className="mt-2">Status: <strong>{reservationStatusLabel(item.status)}</strong>{item.payment_status && ` · Pembayaran: ${paymentStatusLabel(item.payment_status)}`}</p></div>
      <div className="flex flex-col items-start justify-center gap-3 md:items-end"><p className="font-serif text-xl">{money(item.total_amount)}</p>
        {item.status === "pending_payment" && <Link className="btn" href={`/payment/${item.id}`}>
          {item.provider_order_id && item.provider === "offline_demo" && item.payment_status === "pending" ? "Selesaikan simulasi pembayaran" : "Bayar reservasi"}
        </Link>}
      </div>
    </article>)}
    {!items.length && !error && <p>Belum ada reservasi. Rencanakan masa inap Anda <Link className="underline" href="/rooms">di sini</Link>.</p>}
  </div>;
}
