"use client";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import Brand from "./Brand";
export const links = ["Home", "About", "Rooms", "Experiences", "Gallery", "Contact"];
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
        <button className="rounded-full p-2 lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        <div className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-5 bg-ivory p-6 text-walnut lg:static lg:flex lg:flex-row lg:items-center lg:bg-transparent lg:p-0 lg:text-inherit`}>
          {links.map(l => <a key={l} href={`#${l.toLowerCase()}`} onClick={() => setOpen(false)} className="border-b border-transparent hover:border-gold">{l}</a>)}
          <Link href="/rooms" onClick={() => setOpen(false)} className="border-b border-transparent hover:border-gold">Room catalogue</Link>
          <Link href="/login" onClick={() => setOpen(false)} className="border-b border-transparent hover:border-gold">Guest Login</Link>
          <a href="#reservation" onClick={() => setOpen(false)} className="btn">Reserve</a>
        </div>
      </nav>
    </header>
  );
}
