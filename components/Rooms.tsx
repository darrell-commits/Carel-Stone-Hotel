import Link from "next/link";
import type { RowDataPacket } from "mysql2";
import { pool } from "@/lib/db";
import { Reveal } from "./ui";

type Room = RowDataPacket & {
  id: number;
  room_number: string;
  name: string;
  price_per_night: number;
  capacity: number;
  description: string | null;
  image_url: string | null;
};

const money = (value: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

export default async function Rooms() {
  const [rooms] = await pool.execute<Room[]>(
    `SELECT r.id, r.room_number, t.name, r.price_per_night, r.capacity, r.description, r.image_url
     FROM rooms r JOIN room_types t ON t.id=r.room_type_id
     WHERE r.status='available' AND r.housekeeping_status='ready'
     ORDER BY r.price_per_night LIMIT 3`,
  );

  return (
    <section id="rooms" className="bg-white">
      <div className="wrap space-y-20">
        <div className="max-w-3xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[.25em] text-gold">The collection</p>
          <h2 className="h2">Spaces Designed for <em>Serenity.</em></h2>
          <p className="mt-6 max-w-xl leading-8 text-walnut/80">
            Explore considered rooms and suites. Rates and room details are drawn from the hotel catalogue.
          </p>
        </div>
        {rooms.map((room, index) => (
          <Reveal key={room.id} className="grid items-center gap-8 md:grid-cols-12">
            <Link
              href={`/rooms/${room.id}`}
              className={`zoom relative block aspect-[16/10] bg-lime md:col-span-8 ${index % 2 ? "md:order-2" : ""}`}
              aria-label={`View ${room.name}, room ${room.room_number}`}
            >
              {room.image_url ? (
                <img
                  src={room.image_url}
                  alt={`${room.name} at Carel Stone`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center font-serif text-2xl text-forest">Carel Stone</div>
              )}
            </Link>
            <div className="md:col-span-4">
              <p className="text-xs uppercase tracking-[.2em] text-gold">Room {room.room_number}</p>
              <h3 className="mt-2 font-serif text-4xl">{room.name}</h3>
              <p className="my-4 leading-7">{room.description || "A considered room for a restful stay."}</p>
              <p className="text-sm text-taupe">Up to {room.capacity} guests</p>
              <p className="my-5 font-serif text-2xl">{money(room.price_per_night)} <span className="font-sans text-sm">/ night</span></p>
              <Link href={`/rooms/${room.id}`} className="btn">Discover room</Link>
            </div>
          </Reveal>
        ))}
        {!rooms.length && (
          <p className="border border-forest/10 bg-ivory p-6 text-walnut/80">
            Our room catalogue is being updated. Please check availability again shortly.
          </p>
        )}
        <div className="border-t border-forest/10 pt-8">
          <Link href="/rooms" className="border-b border-forest pb-1 text-sm font-medium text-forest">Browse all rooms</Link>
        </div>
      </div>
    </section>
  );
}
