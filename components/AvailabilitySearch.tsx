"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { roomTypeLabel } from "@/lib/labels";

type Room = { id: number; room_number: string; type_name: string; price_per_night: number; capacity: number; image_url: string | null };
export default function AvailabilitySearch() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState({ checkIn: "", checkOut: "", guests: "2" });
  const [dates, setDates] = useState({ checkIn: "", checkOut: "" });
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = { checkIn: String(data.get("checkIn")), checkOut: String(data.get("checkOut")), guests: String(data.get("guests")) };
    setSearch(next);
    setMessage("Memeriksa kamar yang tersedia…");
    try {
      const query = new URLSearchParams(next);
      const response = await fetch(`/api/availability?${query}`);
      const result = await response.json() as Room[] | { error: string };
      if (!response.ok || !Array.isArray(result)) throw new Error("error" in result ? result.error : "Pemeriksaan ketersediaan kamar gagal.");
      setRooms(result);
      setMessage(result.length ? `${result.length} kamar tersedia pada tanggal yang dipilih.` : "Tidak ada kamar yang tersedia pada tanggal tersebut.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Pemeriksaan ketersediaan kamar gagal.");
      setRooms([]);
    }
  }
  const field = "mt-2 block w-full border-b border-forest/20 bg-transparent py-2 outline-none focus:border-gold";
  return (
    <div>
      <form onSubmit={submit} className="grid items-end gap-6 border border-forest/10 bg-ivory p-6 shadow-xl shadow-forest/10 md:grid-cols-4 md:p-8">
        <label>Check-in<input required type="date" name="checkIn" min={today} value={dates.checkIn} onChange={(event) => setDates({ checkIn: event.target.value, checkOut: event.target.value >= dates.checkOut ? "" : dates.checkOut })} className={field} /></label>
        <label>Check-out<input required type="date" name="checkOut" min={dates.checkIn || today} value={dates.checkOut} onChange={(event) => setDates({ ...dates, checkOut: event.target.value })} className={field} /></label>
        <label>Jumlah tamu<input required type="number" name="guests" min={1} max={20} defaultValue={2} className={field} /></label>
        <button className="btn">Cari Kamar</button>
      </form>
      <p role="status" className="mt-4">{message}</p>
      {rooms.length > 0 && <div className="mt-8 grid gap-5 md:grid-cols-3">
        {rooms.map((room) => <article key={room.id} className="bg-ivory p-5">
          <h3 className="font-serif text-2xl">{roomTypeLabel(room.type_name)}</h3>
          <p>Kamar {room.room_number} · maksimal {room.capacity} tamu</p>
          <p className="my-3">{new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(room.price_per_night)} / malam</p>
          <Link className="underline underline-offset-4" href={`/rooms/${room.id}?checkIn=${search.checkIn}&checkOut=${search.checkOut}&guests=${search.guests}`}>Lihat dan pesan</Link>
        </article>)}
      </div>}
    </div>
  );
}
