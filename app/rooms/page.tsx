import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export const dynamic = "force-dynamic";
type Room = RowDataPacket & { id: number; room_number: string; type_name: string; price_per_night: number; capacity: number; description: string | null; image_url: string | null };
export default async function RoomsPage() {
  const [rooms] = await pool.execute<Room[]>(
    `SELECT r.id, r.room_number, t.name AS type_name, r.price_per_night, r.capacity, r.description, r.image_url
     FROM rooms r JOIN room_types t ON t.id=r.room_type_id WHERE r.status='available' AND r.housekeeping_status='ready' ORDER BY r.price_per_night`,
  );
  return <><AppHeader /><main className="mx-auto max-w-7xl px-6 py-16">
    <p className="text-sm uppercase tracking-[.25em] text-gold">Stay with us</p><h1 className="h2 mt-4">Rooms & <em>Suites.</em></h1>
    <p className="my-6 max-w-2xl leading-8">Thoughtfully considered spaces for slower mornings, restful evenings, and everything in between.</p>
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">{rooms.map((room) => <article key={room.id} className="bg-white shadow-lg">
      {room.image_url && <div className="zoom aspect-[4/3]"><img src={room.image_url} alt={room.type_name} className="h-full w-full object-cover" /></div>}
      <div className="p-6"><p className="text-xs uppercase tracking-[.2em] text-gold">Room {room.room_number}</p><h2 className="mt-2 font-serif text-3xl">{room.type_name}</h2><p className="my-3 min-h-12">{room.description}</p><p>Up to {room.capacity} guests</p>
        <p className="my-4 font-serif text-xl">{new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(room.price_per_night)} <span className="font-sans text-sm">/ night</span></p>
        <Link href={`/rooms/${room.id}`} className="btn">Discover this room</Link></div>
    </article>)}</div>
    {!rooms.length && <p className="mt-10">No rooms are currently available to browse. Please check back soon.</p>}
  </main></>;
}
