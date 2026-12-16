"use client";
import AvailabilitySearch from "./AvailabilitySearch";
export default function Reservation() {
  return (
    <section id="reservation" className="bg-lime"><div className="wrap">
      <h2 className="h2 mb-12">Your Stay Begins Here.</h2>
      <AvailabilitySearch />
    </div></section>
  );
}
