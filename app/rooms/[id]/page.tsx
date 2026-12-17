import { notFound } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BookingForm from "@/components/BookingForm";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import { amenityLabel, roomDescription, roomTypeLabel } from "@/lib/labels";

export const dynamic = "force-dynamic";
type Room = RowDataPacket & { id: number; room_number: string; type_name: string; price_per_night: number; capacity: number; description: string | null; amenities: string[] | string | null; image_url: string | null };
export default async function RoomPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ checkIn?: string; checkOut?: string; guests?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  if (!/^\d+$/.test(id)) notFound();
  const [rows] = await pool.execute<Room[]>(
    `SELECT r.id, r.room_number, t.name AS type_name, r.price_per_night, r.capacity, r.description, r.amenities, r.image_url
     FROM rooms r JOIN room_types t ON t.id=r.room_type_id WHERE r.id=? AND r.status='available' AND r.housekeeping_status='ready' LIMIT 1`,
    [id],
  );
  const room = rows[0];
  if (!room) notFound();
  const amenities = typeof room.amenities === "string" ? JSON.parse(room.amenities) as string[] : room.amenities || [];
  return <><AppHeader /><main className="mx-auto max-w-7xl px-6 py-12">
    <p className="text-sm uppercase tracking-[.25em] text-gold">Kamar {room.room_number}</p><h1 className="h2 mt-3">{roomTypeLabel(room.type_name)}</h1>
    <div className="mt-10 grid items-start gap-12 lg:grid-cols-[1.4fr_.8fr]">
      <div>{room.image_url && <img src={room.image_url} alt={roomTypeLabel(room.type_name)} className="max-h-[650px] w-full object-cover shadow-xl" />}
        <p className="my-8 max-w-2xl text-lg leading-8">{roomDescription(room.description)}</p><h2 className="font-serif text-2xl">Detail kamar</h2><p className="mt-3">Maksimal {room.capacity} tamu</p>
        <ul className="mt-4 flex flex-wrap gap-3">{amenities.map((item) => <li key={item} className="border border-walnut/20 px-4 py-2 text-sm">{amenityLabel(item)}</li>)}</ul>
      </div>
      <BookingForm roomId={room.id} capacity={room.capacity} nightlyRate={room.price_per_night} initialIn={query.checkIn} initialOut={query.checkOut} />
    </div>
  </main></>;
}
