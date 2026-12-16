"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

type AvailableRoom = { id: number; room_number: string; room_type: string; price_per_night: number | string; capacity: number };
type Props = { today: string; onCreated: () => Promise<void> };

function addDays(value: string, offset: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

const money = (value: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default function WalkInReservationForm({ today, onCreated }: Props) {
  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(() => addDays(today, 1));
  const [guests, setGuests] = useState("1");
  const [roomId, setRoomId] = useState("");
  const [amountPaid, setAmountPaid] = useState("0");
  const [rooms, setRooms] = useState<AvailableRoom[]>([]);
  const [roomsQueryKey, setRoomsQueryKey] = useState("");
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const validSearch = Boolean(checkIn && checkOut && guests && checkOut > checkIn);
  const queryKey = `${checkIn}|${checkOut}|${guests}`;
  useEffect(() => {
    if (!validSearch) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ checkIn, checkOut, guests });
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setLoadingRooms(true);
      setError("");
      const response = await fetch(`/api/staff/available-rooms?${params}`, { signal: controller.signal });
      const result = await response.json() as AvailableRoom[] | { error: string };
      if (!response.ok || !Array.isArray(result)) {
        if (response.status === 401) throw new Error("Sesi login berakhir. Silakan masuk kembali sebagai petugas.");
        if (response.status === 403) throw new Error("Akun ini tidak memiliki izin petugas. Keluar lalu masuk kembali dengan akun staf.");
        throw new Error("error" in result ? result.error : "Tidak dapat memuat kamar.");
      }
      if (!controller.signal.aborted) {
        setRooms(result);
        setRoomsQueryKey(queryKey);
        setRoomId((current) => result.some((room) => String(room.id) === current) ? current : "");
      }
    })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== "AbortError" && !controller.signal.aborted) {
          setRooms([]);
          setRoomsQueryKey("");
          setError(reason.message || "Tidak dapat memuat kamar.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingRooms(false);
      });
    return () => controller.abort();
  }, [checkIn, checkOut, guests, queryKey, validSearch]);

  const availableRooms = useMemo(
    () => validSearch && roomsQueryKey === queryKey ? rooms : [],
    [validSearch, rooms, roomsQueryKey, queryKey],
  );
  const roomGroups = useMemo(() => {
    const groups = new Map<string, AvailableRoom[]>();
    for (const room of availableRooms) {
      const group = groups.get(room.room_type) || [];
      group.push(room);
      groups.set(room.room_type, group);
    }
    return Array.from(groups.entries());
  }, [availableRooms]);
  const selectedRoom = availableRooms.find((room) => String(room.id) === roomId);
  const nights = useMemo(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn) return 0;
    return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000);
  }, [checkIn, checkOut]);
  const total = selectedRoom ? Math.round(Number(selectedRoom.price_per_night) * nights * 100) / 100 : 0;
  const field = "mt-2 w-full border-b border-forest/20 bg-transparent px-1 py-2 outline-none focus:border-gold";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    try {
      const response = await fetch("/api/staff/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          roomId: Number(roomId),
          checkIn,
          checkOut,
          guests: Number(guests),
          amountPaid: Number(amountPaid),
          paymentMethod: formData.get("paymentMethod"),
        }),
      });
      const result = await response.json() as { id?: number; total?: number; due?: number; status?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Tidak dapat membuat reservasi.");
      setMessage(`Reservasi #${result.id} berhasil dibuat. Total ${money(result.total || 0)}; sisa tagihan ${money(result.due || 0)}.`);
      formElement.reset();
      setRoomId("");
      setAmountPaid("0");
      try {
        await onCreated();
      } catch (reason: unknown) {
        const detail = reason instanceof Error ? reason.message : "Kesalahan tidak diketahui.";
        setError(`Reservasi sudah tersimpan, tetapi daftar belum dapat diperbarui: ${detail}`);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Tidak dapat membuat reservasi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mb-8 border border-forest/10 bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none flex-col gap-4 p-5 marker:hidden sm:flex-row sm:items-center sm:justify-between">
        <span>
          <span className="block text-xs font-semibold uppercase tracking-[.2em] text-gold">Tamu datang langsung</span>
          <span className="mt-1 block font-serif text-2xl text-forest">Buat reservasi walk-in</span>
          <span className="mt-1 block text-sm text-taupe">Masukkan data tamu, pilih kamar yang tersedia, dan catat pembayaran di meja resepsionis.</span>
        </span>
        <span className="btn w-fit whitespace-nowrap">
          <span aria-hidden="true" className="mr-2 text-lg leading-none">+</span>
          Pesanan Walk-In
        </span>
      </summary>
      <form onSubmit={submit} className="grid gap-5 border-t border-forest/10 p-5 md:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm">Nama lengkap tamu<input name="name" required minLength={2} maxLength={120} className={field} /></label>
        <label className="text-sm">Email<input name="email" required type="email" maxLength={190} className={field} /></label>
        <label className="text-sm">Nomor telepon<input name="phone" required type="tel" minLength={6} maxLength={30} className={field} /></label>
        <label className="text-sm">Tanggal check-in<input type="date" required min={today} value={checkIn} onChange={(event) => { const next = event.target.value; setCheckIn(next); if (!checkOut || checkOut <= next) setCheckOut(addDays(next, 1)); }} className={field} /></label>
        <label className="text-sm">Tanggal check-out<input type="date" required min={checkIn || today} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} className={field} /></label>
        <label className="text-sm">Jumlah tamu<input type="number" min="1" max="20" required value={guests} onChange={(event) => setGuests(event.target.value)} className={field} /></label>
        <label className="text-sm md:col-span-2">Kamar tersedia
          <select required value={roomId} onChange={(event) => setRoomId(event.target.value)} className={field}>
            <option value="">{loadingRooms ? "Memeriksa ketersediaan…" : "Pilih kamar"}</option>
            {roomGroups.map(([roomType, typeRooms]) => (
              <optgroup key={roomType} label={roomType}>
                {typeRooms.map((room) => <option key={room.id} value={room.id}>Kamar {room.room_number} · {money(Number(room.price_per_night))}/malam · maks. {room.capacity} tamu</option>)}
              </optgroup>
            ))}
          </select>
          {!loadingRooms && validSearch && !availableRooms.length && <span className="mt-1 block text-xs text-taupe">{error || "Tidak ada kamar siap yang cocok dengan tanggal dan jumlah tamu ini."}</span>}
        </label>
        <label className="text-sm">Pembayaran diterima (IDR)
          <input name="amountPaid" type="number" min="0" max={total} step="1" required value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} className={field} />
        </label>
        <label className="text-sm">Metode pembayaran
          <select name="paymentMethod" className={field}>
            <option value="cash">Tunai</option><option value="card">Kartu</option><option value="bank_transfer">Transfer bank</option><option value="other">Lainnya</option>
          </select>
        </label>
        <div className="border border-forest/10 bg-beige/60 p-4 text-sm">
          <p>Durasi: <strong>{nights} malam</strong></p>
          <p className="mt-1">Total tagihan: <strong>{money(total)}</strong></p>
          <p className="mt-1">Sisa setelah pembayaran: <strong>{money(Math.max(0, total - Number(amountPaid || 0)))}</strong></p>
        </div>
        {(error || message) && <p role={error ? "alert" : "status"} className={`text-sm md:col-span-2 lg:col-span-3 ${error ? "text-red-800" : "text-forest"}`}>{error || message}</p>}
        <div className="md:col-span-2 lg:col-span-3">
          <button className="btn" disabled={busy || loadingRooms || !selectedRoom}>{busy ? "Menyimpan reservasi…" : "Buat reservasi & catat pembayaran"}</button>
        </div>
      </form>
    </details>
  );
}
