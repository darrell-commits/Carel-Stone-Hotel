"use client";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import Brand from "./Brand";
export const links = [
  { label: "Beranda", id: "home" },
  { label: "Tentang", id: "about" },
  { label: "Kamar", id: "rooms" },
  { label: "Pengalaman", id: "experiences" },
  { label: "Galeri", id: "gallery" },
  { label: "Kontak", id: "contact" },
];
export default function Navbar() {
  const [solid, setSolid] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => {
    const f = () => setSolid(window.scrollY > 40);
    f(); window.addEventListener("scroll", f); return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solid || open ? "bg-ivory text-walnut shadow-md" : "text-white"}`}>
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Brand light={!solid && !open} />
        <button className="rounded-full p-2 lg:hidden" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        <div className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-5 bg-ivory p-6 text-walnut lg:static lg:flex lg:flex-row lg:items-center lg:bg-transparent lg:p-0 lg:text-inherit`}>
          {links.map(({ label, id }) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className="border-b border-transparent hover:border-gold">{label}</a>)}
          <Link href="/rooms" onClick={() => setOpen(false)} className="border-b border-transparent hover:border-gold">Katalog kamar</Link>
          <Link href="/login" onClick={() => setOpen(false)} className="border-b border-transparent hover:border-gold">Masuk tamu</Link>
          <a href="#reservation" onClick={() => setOpen(false)} className="btn">Pesan kamar</a>
        </div>
      </nav>
    </header>
  );
}
