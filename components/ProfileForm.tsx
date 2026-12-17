"use client";

import { useState, type FormEvent } from "react";
export default function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/account/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.get("name"), phone: form.get("phone") || null }) });
    const result = await response.json() as { error?: string };
    setMessage(response.ok ? "Profil berhasil disimpan." : result.error || "Profil tidak dapat disimpan.");
  }
  const field = "mt-2 block w-full border-b border-taupe bg-transparent py-3";
  return <form onSubmit={submit} className="mt-8 space-y-6 bg-white p-8 shadow-lg">
    <label className="block">Nama<input required name="name" defaultValue={name} minLength={2} maxLength={120} className={field} /></label>
    <label className="block">Email<input disabled value={email} className={`${field} opacity-60`} /></label>
    <label className="block">Nomor telepon<input name="phone" defaultValue={phone} maxLength={30} className={field} /></label>
    <button className="btn">Simpan profil</button><p role="status">{message}</p>
  </form>;
}
