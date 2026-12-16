"use client";
import { Photo, Reveal } from "./ui";
const items = [
  ["Fine Dining", "Seasonal menus by candlelight.", "1414235077428-338989a2e8c0"],
  ["Wellness & Spa", "Quiet rituals to restore you.", "1540555700478-4be289fbecef"],
  ["Infinity Pool", "Still water meeting the horizon.", "1571896349842-33c89424de2d"],
  ["Private Lounge", "A calm room for slow evenings.", "1445019980597-93fa8acb246c"],
  ["Exclusive Hospitality", "Service that remembers you.", "1551882547-ff40c63fe5fa"],
];
export default function Experiences() {
  return (
    <section id="experiences" className="wrap">
      <h2 className="h2 mb-14">Moments Worth Remembering.</h2>
      <div className="grid gap-8 md:grid-cols-6">
        {items.map(([t, d, img], i) => (
          <Reveal key={t} className={i < 2 ? "md:col-span-3" : "md:col-span-2"}>
            <Photo id={img} alt={t} className={i < 2 ? "aspect-[4/5]" : "aspect-[3/4]"} />
            <h3 className="mt-4 font-serif text-3xl">{t}</h3><p>{d}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
