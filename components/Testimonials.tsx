import { Reveal } from "./ui";

const principles = [
  ["Quietly considered", "Spaces and details made to feel calm, warm, and welcoming."],
  ["Room to unwind", "A slower rhythm, with comfort at the centre of every stay."],
  ["Thoughtful hospitality", "A personal welcome and care for the moments that matter."],
];

export default function Testimonials() {
  return (
    <section className="wrap">
      <div className="mx-auto max-w-3xl text-center">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[.25em] text-gold">The Carel Stone feeling</p>
        <h2 className="font-serif text-4xl leading-tight sm:text-5xl">The little things make a stay.</h2>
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
