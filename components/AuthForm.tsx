"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export default function AuthForm({ mode, portal = false, nextPath = "", initialError = "" }: { mode: "login" | "register"; portal?: boolean; nextPath?: string; initialError?: string }) {
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(mode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "register"
          ? { name: data.name, email: data.email, password: data.password }
          : { identifier: portal ? data.identifier : data.email, password: data.password, portal, nextPath }),
      });
      const result = await response.json() as { error?: string; redirect?: string };
      if (!response.ok) throw new Error(result.error || "Tidak dapat melanjutkan.");
      router.push(result.redirect || "/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Tidak dapat melanjutkan.");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-2 w-full border-b border-taupe bg-transparent px-1 py-3 outline-none focus:border-gold";
  return (
    <form action={mode === "register" ? "/api/auth/register" : "/api/auth/login"} method="post" onSubmit={submit} className="space-y-5">
      {mode === "login" && <>
        <input type="hidden" name="portal" value={portal ? "true" : "false"} />
        <input type="hidden" name="nextPath" value={nextPath} />
      </>}
      {mode === "register" && <label className="block text-sm">Nama lengkap<input name="name" required minLength={2} maxLength={120} autoComplete="name" className={field} /></label>}
      <label className="block text-sm">{portal ? "Nama pengguna atau email" : "Email"}<input name={portal ? "identifier" : "email"} required type={portal ? "text" : "email"} autoComplete={portal ? "username" : "email"} className={field} /></label>
      <label className="block text-sm">Kata sandi
        <span className="relative block">
          <input
            name="password"
            required
            type={showPassword ? "text" : "password"}
            minLength={mode === "register" ? 8 : 1}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            aria-describedby={mode === "register" ? "password-guidance" : undefined}
            className={`${field} pr-12`}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-1 inline-flex items-center text-taupe hover:text-walnut"
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
        {mode === "register" && <span id="password-guidance" className="mt-1 block text-xs text-taupe">Minimal 8 karakter.</span>}
      </label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button disabled={busy} className="btn w-full disabled:opacity-50">{busy ? "Mohon tunggu…" : mode === "register" ? "Buat akun" : "Masuk"}</button>
    </form>
  );
}
