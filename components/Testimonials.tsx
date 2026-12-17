import { Reveal } from "./ui";

const principles = [
  ["Dirancang dengan cermat", "Ruang dan detail yang terasa tenang, hangat, dan menyambut."],
  ["Waktu untuk beristirahat", "Ritme yang lebih santai dengan kenyamanan di setiap masa inap."],
  ["Keramahan penuh perhatian", "Sambutan personal dan perhatian pada setiap momen."],
];

export default function Testimonials() {
  return (
    <section className="wrap">
      <div className="mx-auto max-w-3xl text-center">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[.25em] text-gold">Nuansa Carel Stone</p>
        <h2 className="font-serif text-4xl leading-tight sm:text-5xl">Perhatian pada detail membuat perbedaan.</h2>
      </div>
      <div className="mt-14 grid gap-8 md:grid-cols-3">
        {principles.map(([title, detail], index) => (
          <Reveal key={title} className="border-t border-forest/20 pt-6">
            <p className="font-serif text-3xl text-forest">0{index + 1}</p>
            <h3 className="mt-5 font-serif text-2xl">{title}</h3>
            <p className="mt-3 leading-7 text-walnut/80">{detail}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
