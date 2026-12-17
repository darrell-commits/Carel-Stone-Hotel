"use client";

import { useEffect, useState } from "react";
import { roomTypeLabel } from "@/lib/labels";

type RoomStatus = "ready" | "occupied" | "needs_cleaning" | "cleaning";
type Room = { id: number; room_number: string; room_type: string; status: string; housekeeping_status: RoomStatus };
const labels: Record<RoomStatus, string> = {
  ready: "Siap",
  occupied: "Sedang ditempati",
  needs_cleaning: "Perlu dibersihkan",
  cleaning: "Sedang dibersihkan",
};

export default function StaffRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<number | null>(null);

  async function load() {
    const response = await fetch("/api/staff/rooms");
    const result = await response.json() as Room[] | { error: string };
    if (!response.ok || !Array.isArray(result)) {
      throw new Error("error" in result ? result.error : "Tidak dapat memuat operasional kamar.");
    }
    setRooms(result);
  }

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(load).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : "Tidak dapat memuat operasional kamar.");
    });
    return () => { active = false; };
  }, []);

  async function update(room: Room, status: "cleaning" | "ready") {
    setBusy(room.id);
    setMessage("");
    try {
      const response = await fetch("/api/staff/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId: room.id, status }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Tidak dapat memperbarui status kamar.");
      setMessage(`Status kamar ${room.room_number} berhasil diperbarui.`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tidak dapat memperbarui status kamar.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="mt-12">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[.22em] text-gold">Tata graha</p>
        <h2 className="mt-2 font-serif text-3xl">Kesiapan kamar</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-taupe">Ikuti alur kamar: perlu dibersihkan → sedang dibersihkan → siap digunakan. Kamar dalam perawatan tidak dapat disiapkan untuk tamu.</p>
      </div>
      {message && <p role="status" className="mb-4 text-sm">{message}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => (
          <article key={room.id} className="border border-forest/10 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs uppercase tracking-[.18em] text-gold">Kamar {room.room_number}</p><h3 className="mt-1 font-serif text-xl">{roomTypeLabel(room.room_type)}</h3></div>
              <span className="rounded-full bg-beige px-3 py-1 text-xs">{room.status === "maintenance" ? "Dalam perawatan" : labels[room.housekeeping_status]}</span>
            </div>
            {room.status === "maintenance" && <p className="mt-3 text-xs text-red-800">Kamar ditandai untuk perawatan oleh Admin.</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              {room.status !== "maintenance" && room.housekeeping_status === "needs_cleaning" && (
                <button
                  type="button"
                  disabled={busy === room.id}
                  onClick={() => void update(room, "cleaning")}
                  className="rounded border border-forest/20 px-3 py-2 text-xs transition hover:border-forest hover:text-forest disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy === room.id ? "Menyimpan…" : "Mulai dibersihkan"}
                </button>
              )}
              {room.status !== "maintenance" && room.housekeeping_status === "cleaning" && (
                <button
                  type="button"
                  disabled={busy === room.id}
                  onClick={() => void update(room, "ready")}
                  className="rounded border border-forest/20 px-3 py-2 text-xs transition hover:border-forest hover:text-forest disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy === room.id ? "Menyimpan…" : "Tandai siap"}
                </button>
              )}
              {room.status !== "maintenance" && room.housekeeping_status === "ready" && <span className="text-xs text-taupe">Siap digunakan tamu.</span>}
              {room.housekeeping_status === "occupied" && <span className="text-xs text-taupe">Status berubah setelah tamu check-out.</span>}
            </div>
          </article>
        ))}
        {!rooms.length && <p className="text-sm text-taupe">Belum ada kamar.</p>}
      </div>
    </section>
  );
}
