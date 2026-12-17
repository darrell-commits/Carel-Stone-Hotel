"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { src } from "./ui";
export default function Hero() {
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 900], [0, still ? 0 : 140]);
  return (
    <section id="home" className="relative flex min-h-[44rem] items-end overflow-hidden bg-walnut text-white lg:min-h-svh">
      <motion.div style={{ y }} className="absolute inset-0">
        <motion.img src={src("1564501049412-61c2a3083791", 2200)} alt="Bagian luar hotel Carel Stone" className="h-full w-full object-cover" initial={{ scale: 1 }} animate={{ scale: still ? 1 : 1.12 }} transition={{ duration: 18 }} />
      </motion.div>
      <div className="absolute inset-0 bg-black/40" />
      <motion.div className="relative mx-auto w-full max-w-7xl px-6 pb-20 pt-32" initial={still ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.3, delay: .3 }}>
        <h1 className="max-w-4xl font-serif text-[clamp(3.5rem,10vw,8.5rem)] leading-[.9]">Keanggunan yang Tak Lekang Waktu.</h1>
        <p className="my-7 max-w-md text-lg">Temukan tempat beristirahat dengan arsitektur klasik dan kenyamanan modern.</p>
        <div className="flex flex-wrap gap-4"><a href="#rooms" className="btn bg-ivory text-walnut">Jelajahi Kamar</a><a href="#about" className="btn">Kisah Kami</a></div>
        <a href="#about" className="mt-10 block text-sm">Gulir untuk menjelajahi</a>
      </motion.div>
    </section>
  );
}
