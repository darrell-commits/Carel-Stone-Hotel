"use client";
import { links } from "./Navbar";
import Link from "next/link";
import Brand from "./Brand";

export default function Footer() {
  return (
    <footer id="contact" className="bg-forest text-ivory"><div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-[1.2fr_.8fr_.8fr]">
      <div><Brand light /><p className="mt-5 max-w-sm font-serif text-2xl italic text-ivory/80">Kemewahan dalam suasana yang tenang.</p></div>
      <div><p className="mb-4 text-xs uppercase tracking-[.22em] text-ivory/60">Jelajahi</p><div className="grid grid-cols-2 gap-3 text-sm">{links.map(({ label, id }) => <a key={id} href={`#${id}`} className="hover:text-gold">{label}</a>)}</div></div>
      <div><p className="mb-4 text-xs uppercase tracking-[.22em] text-ivory/60">Masa inap Anda</p><div className="flex flex-col gap-3 text-sm"><Link href="/rooms">Katalog kamar</Link><Link href="/login">Masuk tamu</Link></div></div>
      <div className="border-t border-ivory/15 pt-5 text-xs text-ivory/60 md:col-span-3">© {new Date().getFullYear()} Carel Stone. Hak cipta dilindungi.</div>
    </div></footer>
  );
}
