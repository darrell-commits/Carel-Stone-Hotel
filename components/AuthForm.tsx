"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export default function AuthForm({ mode, portal = false, nextPath = "" }: { mode: "login" | "register"; portal?: boolean; nextPath?: string }) {
  const [error, setError] = useState("");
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
          ? data
          : { identifier: portal ? data.identifier : data.email, password: data.password, portal }),
      });
      const result = await response.json() as { error?: string; redirect?: string };
      if (!response.ok) throw new Error(result.error || "Unable to continue.");
      router.push(nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : result.redirect || "/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to continue.");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-2 w-full border-b border-taupe bg-transparent px-1 py-3 outline-none focus:border-gold";
  return (
    <form onSubmit={submit} className="space-y-5">
      {mode === "register" && <label className="block text-sm">Full name<input name="name" required minLength={2} maxLength={120} autoComplete="name" className={field} /></label>}
      <label className="block text-sm">{portal ? "Username or email" : "Email"}<input name={portal ? "identifier" : "email"} required type={portal ? "text" : "email"} autoComplete={portal ? "username" : "email"} className={field} /></label>
      <label className="block text-sm">Password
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
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span>
        {mode === "register" && <span id="password-guidance" className="mt-1 block text-xs text-taupe">At least 8 characters.</span>}
      </label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button disabled={busy} className="btn w-full disabled:opacity-50">{busy ? "Please wait…" : mode === "register" ? "Create account" : "Login"}</button>
    </form>
  );
}
