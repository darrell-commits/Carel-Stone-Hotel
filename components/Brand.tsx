import Image from "next/image";
import Link from "next/link";

export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3" aria-label="Beranda Carel Stone">
      <Image
        src="/brand/carel-stone-monogram.png"
        alt=""
        width={48}
        height={48}
        priority
        className="h-10 w-10 rounded-full object-cover"
      />
      <span className={`font-serif text-xl tracking-[.1em] sm:text-2xl ${light ? "text-ivory" : "text-forest"}`}>
        Carel Stone
      </span>
    </Link>
  );
}
