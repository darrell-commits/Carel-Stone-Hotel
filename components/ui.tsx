"use client";
import { motion, useReducedMotion } from "framer-motion";
export const src = (id: string, w = 1200) => {
  void w;
  return `/images/unsplash-${id}.jpg`;
};
export function Photo({ id, alt, className = "" }: { id: string; alt: string; className?: string }) {
  return <div className={`zoom bg-lime ${className}`}><img src={src(id)} alt={alt} loading="lazy" onError={e => (e.currentTarget.style.opacity = "0")} /></div>;
}
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const still = useReducedMotion();
  return <motion.div className={className} initial={still ? false : { opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: .9 }}>{children}</motion.div>;
}
