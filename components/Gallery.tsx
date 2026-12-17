"use client";
import { useRef, useState } from "react";
import { src } from "./ui";
const shots = [["1542314831-068cd1dbfeeb", "Bagian luar hotel"], ["1566073771259-6a8506099945", "Kolam renang dan taman"], ["1631049307264-da0ec9d70304", "Kamar tamu"], ["1414235077428-338989a2e8c0", "Restoran"], ["1445019980597-93fa8acb246c", "Lounge"], ["1520250497591-112f2f40a3f4", "Arsitektur"]];
export default function Gallery() {
  const ref = useRef<HTMLDialogElement>(null);
  const [shot, setShot] = useState(shots[0]);
  function openShot(nextShot: string[]) {
    setShot(nextShot);
    ref.current?.showModal();
    ref.current?.focus();
  }
  return (
    <section id="gallery" className="bg-beige"><div className="wrap">
      <h2 className="h2 mb-14">Arsitektur & Galeri</h2>
      <div className="columns-2 gap-4 md:columns-3">
        {shots.map((s, i) => (
          <button key={s[1]} className={`zoom mb-4 block w-full ${i % 3 === 1 ? "aspect-square" : "aspect-[3/4]"}`} onClick={() => openShot(s)}>
            <img src={src(s[0], 800)} alt={s[1]} loading="lazy" />
          </button>
        ))}
      </div>
      <dialog ref={ref} tabIndex={-1} aria-label={`Pratinjau gambar: ${shot[1]}`} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); ref.current?.close(); } }} onCancel={(event) => { event.preventDefault(); ref.current?.close(); }} onClick={() => ref.current?.close()} className="m-auto max-w-4xl bg-transparent backdrop:bg-black/85">
        <img src={src(shot[0], 1600)} alt={shot[1]} className="max-h-[80vh]" />
        <button type="button" className="mt-2 text-white" onClick={() => ref.current?.close()}>Tutup</button>
      </dialog>
    </div></section>
  );
}
