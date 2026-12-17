"use client";

import { useState, type FormEvent } from "react";
export default function Md5Demo() {
  const [digest, setDigest] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const text = String(new FormData(event.currentTarget).get("text") || "");
    const response = await fetch("/api/learning/md5", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    const result = await response.json() as { digest?: string; error?: string };
    if (!response.ok) { setError(result.error || "Tidak dapat menghitung hash demonstrasi."); return; }
    setDigest(result.digest || "");
  }
  return <form onSubmit={submit} className="bg-white p-8 shadow-lg">
    <label className="block">Teks untuk demonstrasi<input name="text" maxLength={500} required className="mt-2 block w-full border-b border-taupe bg-transparent py-3" /></label>
    <button className="btn mt-6">Hitung demonstrasi MD5</button>
    {digest && <p className="mt-6 break-all font-mono text-sm">Hash MD5: {digest}</p>}
    {error && <p role="alert" className="mt-4 text-red-800">{error}</p>}
  </form>;
}
