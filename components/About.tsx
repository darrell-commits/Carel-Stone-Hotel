"use client";
import { Photo, Reveal } from "./ui";
export default function About() {
  return (
    <section id="about" className="wrap grid items-center gap-16 md:grid-cols-2">
      <Reveal className="relative pb-16 pr-12">
        <Photo id="1542314831-068cd1dbfeeb" alt="Classic hotel facade" className="aspect-[3/4] rounded-t-full" />
        <Photo id="1582719478250-c89cae4dc85b" alt="Warm hotel interior" className="absolute bottom-0 right-0 aspect-square w-1/2 border-8 border-ivory" />
      </Reveal>
      <Reveal>
        <h2 className="h2">An Art of Living <em>Beautifully.</em></h2>
        <p className="my-8 max-w-md leading-8">At Carel Stone, every detail is thoughtfully curated to create an experience beyond an ordinary stay. Inspired by timeless architecture and contemporary comfort, we offer a sanctuary where elegance feels effortless.</p>
        <a href="#experiences" className="border-b border-gold pb-1">Explore Our Story</a>
      </Reveal>
    </section>
  );
}
