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
        <motion.img src={src("1564501049412-61c2a3083791", 2200)} alt="Carel Stone hotel exterior" className="h-full w-full object-cover" initial={{ scale: 1 }} animate={{ scale: still ? 1 : 1.12 }} transition={{ duration: 18 }} />
      </motion.div>
      <div className="absolute inset-0 bg-black/40" />
      <motion.div className="relative mx-auto w-full max-w-7xl px-6 pb-20 pt-32" initial={still ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.3, delay: .3 }}>
        <h1 className="max-w-4xl font-serif text-[clamp(3.5rem,10vw,8.5rem)] leading-[.9]">Stay in Timeless Elegance.</h1>
        <p className="my-7 max-w-md text-lg">Discover a sanctuary where classic architecture meets modern comfort.</p>
        <div className="flex flex-wrap gap-4"><a href="#rooms" className="btn bg-ivory text-walnut">Explore Our Rooms</a><a href="#about" className="btn">Discover Our Story</a></div>
        <a href="#about" className="mt-10 block text-sm">Scroll to discover</a>
      </motion.div>
    </section>
  );
}
