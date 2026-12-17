"use client";

import { useEffect, useState, type FormEvent } from "react";
import { roomTypeLabel } from "@/lib/labels";

type RoomType = { id: number; name: string };
type Room = { id: number; room_number: string; room_type_id: number; type_name: string; price_per_night: number; capacity: number; description: string | null; amenities: string[] | string | null; image_url: string | null; status: "available" | "maintenance" | "inactive" };
type FormValue = { roomNumber: string; roomTypeId: string; pricePerNight: string; capacity: string; description: string; amenities: string; imageUrl: string; status: Room["status"] };
const empty: FormValue = { roomNumber: "", roomTypeId: "", pricePerNight: "", capacity: "2", description: "", amenities: "", imageUrl: "", status: "available" };
const money = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const roomStatusLabels: Record<Room["status"], string> = { available: "Tersedia", maintenance: "Dalam perawatan", inactive: "Nonaktif" };

export default function AdminRoomManager() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [types, setTypes] = useState<RoomType[]>([]);
  const [form, setForm] = useState<FormValue>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [typeName, setTypeName] = useState("");

  async function load() {
    const [roomResponse, typeResponse] = await Promise.all([fetch("/api/admin/rooms"), fetch("/api/admin/room-types")]);
    const roomData = await roomResponse.json() as Room[] | { error: string };
    const typeData = await typeResponse.json() as RoomType[] | { error: string };
    if (!roomResponse.ok || !Array.isArray(roomData)) throw new Error("error" in roomData ? roomData.error : "Tidak dapat memuat data kamar.");
    if (!typeResponse.ok || !Array.isArray(typeData)) throw new Error("error" in typeData ? typeData.error : "Tidak dapat memuat tipe kamar.");
    setRooms(roomData);
    setTypes(typeData);
  }
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(load).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : "Tidak dapat memuat data kamar.");
    });
    return () => { active = false; };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const payload = {
      roomNumber: form.roomNumber.trim(), roomTypeId: Number(form.roomTypeId), pricePerNight: Number(form.pricePerNight),
      capacity: Number(form.capacity), description: form.description || null,
      amenities: form.amenities.split(",").map((value) => value.trim()).filter(Boolean), imageUrl: form.imageUrl || null, status: form.status,
    };
    const response = await fetch(editing ? `/api/admin/rooms/${editing}` : "/api/admin/rooms", {
      method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    const result = await response.json() as { error?: string };
    if (!response.ok) { setMessage(result.error || "Tidak dapat menyimpan kamar."); return; }
    setForm(empty); setEditing(null); setMessage("Data kamar berhasil disimpan."); await load();
  }

  function edit(room: Room) {
    const amenities = typeof room.amenities === "string" ? JSON.parse(room.amenities) as string[] : room.amenities || [];
    setForm({ roomNumber: room.room_number, roomTypeId: String(room.room_type_id), pricePerNight: String(room.price_per_night), capacity: String(room.capacity), description: room.description || "", amenities: amenities.join(", "), imageUrl: room.image_url || "", status: room.status });
    setEditing(room.id);
  }

  async function remove(room: Room) {
    if (!window.confirm(`Hapus kamar ${room.room_number}?`)) return;
    const response = await fetch(`/api/admin/rooms/${room.id}`, { method: "DELETE" });
    const result = await response.json() as { error?: string };
    setMessage(response.ok ? "Kamar berhasil dihapus." : result.error || "Tidak dapat menghapus kamar.");
    if (response.ok) await load();
  }

  async function createType(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/room-types", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: typeName, capacity: Number(formData.get("typeCapacity")), basePrice: Number(formData.get("typePrice")), amenities: [] }) });
    const result = await response.json() as { error?: string };
    if (!response.ok) { setMessage(result.error || "Tidak dapat menambahkan tipe kamar."); return; }
    setTypeName(""); await load(); setMessage("Tipe kamar berhasil disimpan.");
  }

  const field = "mt-1 w-full border-b border-taupe bg-transparent px-1 py-2";
  return <div className="space-y-10">
    <div className="grid gap-8 xl:grid-cols-[1.3fr_.7fr]">
      <form onSubmit={save} className="grid gap-5 bg-white p-7 shadow-lg md:grid-cols-2">
        <h2 className="font-serif text-3xl md:col-span-2">{editing ? "Ubah data kamar" : "Tambah kamar"}</h2>
        <label>Nomor kamar<input required value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} className={field} /></label>
        <label>Tipe kamar<select required value={form.roomTypeId} onChange={(e) => setForm({ ...form, roomTypeId: e.target.value })} className={field}><option value="">Pilih tipe</option>{types.map((type) => <option key={type.id} value={type.id}>{roomTypeLabel(type.name)}</option>)}</select></label>
        <label>Harga per malam (IDR)<input required type="number" min="0" step="1000" value={form.pricePerNight} onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })} className={field} /></label>
        <label>Kapasitas<input required type="number" min="1" max="20" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className={field} /></label>
        <label className="md:col-span-2">Deskripsi<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={field} /></label>
        <label className="md:col-span-2">Fasilitas (pisahkan dengan koma)<input value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} className={field} /></label>
        <label className="md:col-span-2">URL foto atau jalur lokal<input type="text" placeholder="/images/foto-kamar.jpg" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className={field} /></label>
        <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Room["status"] })} className={field}><option value="available">Tersedia</option><option value="maintenance">Dalam perawatan</option><option value="inactive">Nonaktif</option></select></label>
        <div className="flex items-end gap-3"><button className="btn">{editing ? "Simpan perubahan" : "Tambah kamar"}</button>{editing && <button type="button" className="underline" onClick={() => { setEditing(null); setForm(empty); }}>Batal</button>}</div>
      </form>

      <form onSubmit={createType} className="bg-white p-7 shadow-lg">
        <h2 className="font-serif text-3xl">Tipe kamar</h2><label className="mt-5 block">Nama tipe<input required minLength={2} maxLength={100} value={typeName} onChange={(e) => setTypeName(e.target.value)} className={field} /></label>
        <label className="mt-4 block">Kapasitas standar<input required name="typeCapacity" type="number" min="1" max="20" defaultValue="2" className={field} /></label>
        <label className="mt-4 block">Harga dasar (IDR)<input required name="typePrice" type="number" min="0" defaultValue="1800000" className={field} /></label>
        <button className="btn mt-6">Tambah tipe kamar</button>
      </form>
    </div>
    <p role="status">{message}</p>
    <div className="overflow-x-auto bg-white shadow-lg"><table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b bg-beige"><tr>{["Kamar", "Tipe", "Harga/malam", "Kapasitas", "Status", "Tindakan"].map((item) => <th key={item} className="p-4">{item}</th>)}</tr></thead><tbody>
      {rooms.map((room) => <tr key={room.id} className="border-b border-walnut/10"><td className="p-4">{room.room_number}</td><td className="p-4">{roomTypeLabel(room.type_name)}</td><td className="p-4">{money(room.price_per_night)}</td><td className="p-4">{room.capacity}</td><td className="p-4">{roomStatusLabels[room.status]}</td><td className="space-x-4 p-4"><button className="underline" onClick={() => edit(room)}>Ubah</button><button className="text-red-800 underline" onClick={() => void remove(room)}>Hapus</button></td></tr>)}
      {!rooms.length && <tr><td className="p-4" colSpan={6}>Belum ada kamar.</td></tr>}
    </tbody></table></div>
  </div>;
}
