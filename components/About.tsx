"use client";
import { Photo, Reveal } from "./ui";
export default function About() {
  return (
    <section id="about" className="wrap grid items-center gap-16 md:grid-cols-2">
      <Reveal className="relative pb-16 pr-12">
        <Photo id="1542314831-068cd1dbfeeb" alt="Fasad hotel klasik" className="aspect-[3/4] rounded-t-full" />
        <Photo id="1582719478250-c89cae4dc85b" alt="Interior hotel yang hangat" className="absolute bottom-0 right-0 aspect-square w-1/2 border-8 border-ivory" />
      </Reveal>
      <Reveal>
        <h2 className="h2">Seni Menikmati Hidup <em>dengan Indah.</em></h2>
        <p className="my-8 max-w-md leading-8">Di Carel Stone, setiap detail dirancang dengan cermat untuk menghadirkan pengalaman yang istimewa. Terinspirasi arsitektur klasik dan kenyamanan masa kini, kami menghadirkan tempat beristirahat dengan keanggunan yang terasa alami.</p>
        <a href="#experiences" className="border-b border-gold pb-1">Jelajahi Cerita Kami</a>
      </Reveal>
    </section>
  );
}
