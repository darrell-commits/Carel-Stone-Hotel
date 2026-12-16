"use client";

import { useEffect, useState, type FormEvent } from "react";

type Role = "user" | "admin" | "staff" | "manager";
type User = { id: number; name: string; username: string | null; email: string; role: Role; phone: string | null; is_active: boolean | number; created_at: string };
const field = "mt-1 w-full border-b border-forest/20 bg-transparent px-1 py-2 outline-none focus:border-gold";
const roleLabels: Record<Role, string> = { user: "Tamu", staff: "Staf / Resepsionis", manager: "Manajer", admin: "Admin" };

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const response = await fetch("/api/admin/users");
    const data = await response.json() as User[] | { error: string };
    if (!response.ok || !Array.isArray(data)) throw new Error("error" in data ? data.error : "Tidak dapat memuat data pengguna.");
    setUsers(data);
  }

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(load).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : "Tidak dapat memuat data pengguna.");
    });
    return () => { active = false; };
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          username: form.get("username"),
          email: form.get("email"),
          password: form.get("password"),
          role: form.get("role"),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Tidak dapat membuat akun.");
      formElement.reset();
      setMessage("Akun tim berhasil dibuat. Kata sandi disimpan dalam bentuk hash.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tidak dapat membuat akun.");
    } finally {
      setBusy(false);
    }
  }

  async function update(user: User, changes: { isActive: boolean } | { role: Role }) {
    setMessage("");
    const response = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const data = await response.json() as { error?: string };
    if (!response.ok) {
      setMessage(data.error || "Tidak dapat memperbarui akun.");
      return;
    }
    setMessage("Akun berhasil diperbarui.");
    await load();
  }

  function isRole(value: string): value is Role {
    return value === "user" || value === "admin" || value === "staff" || value === "manager";
  }

  return (
    <div className="space-y-8">
      <form onSubmit={create} className="grid gap-5 border border-forest/10 bg-white p-6 shadow-sm md:grid-cols-2 lg:grid-cols-3">
        <div className="md:col-span-2 lg:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-[.22em] text-gold">Pengelolaan akses</p>
          <h2 className="mt-2 font-serif text-3xl">Buat akun tim</h2>
        </div>
        <label className="text-sm">Nama lengkap<input name="name" required minLength={2} maxLength={120} className={field} /></label>
        <label className="text-sm">Nama pengguna<input name="username" required minLength={3} maxLength={60} pattern="[A-Za-z0-9._-]+" className={field} /></label>
        <label className="text-sm">Email<input name="email" required type="email" maxLength={190} className={field} /></label>
        <label className="text-sm">Kata sandi sementara<input name="password" required type="password" minLength={8} maxLength={128} className={field} /></label>
        <label className="text-sm">Peran<select name="role" className={field}><option value="staff">Staf / Resepsionis</option><option value="manager">Manajer</option><option value="admin">Admin</option></select></label>
        <div className="flex items-end"><button className="btn" disabled={busy}>{busy ? "Membuat akun…" : "Buat akun"}</button></div>
      </form>

      <p role="status" className="text-sm">{message}</p>
      <div className="overflow-x-auto border border-forest/10 bg-white shadow-sm">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="border-b border-forest/10 bg-beige"><tr>{["Nama", "Nama pengguna", "Email", "Peran", "Telepon", "Status", "Tindakan"].map((item) => <th key={item} className="p-4 font-medium">{item}</th>)}</tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-forest/10">
                <td className="p-4">{user.name}</td>
                <td className="p-4">{user.username || "—"}</td>
                <td className="p-4">{user.email}</td>
                <td className="p-4">
                  <select
                    value={user.role}
                    aria-label={`Peran untuk ${user.name}`}
                    onChange={(event) => {
                      if (isRole(event.target.value)) void update(user, { role: event.target.value });
                    }}
                    className="border-b border-forest/20 bg-transparent py-1"
                  >
                    {(["user", "staff", "manager", "admin"] as const).map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
                  </select>
                </td>
                <td className="p-4">{user.phone || "—"}</td>
                <td className="p-4">{user.is_active ? "Aktif" : "Nonaktif"}</td>
                <td className="p-4"><button className="underline underline-offset-4" onClick={() => void update(user, { isActive: !user.is_active })}>{user.is_active ? "Nonaktifkan" : "Aktifkan"}</button></td>
              </tr>
            ))}
            {!users.length && <tr><td className="p-4" colSpan={7}>Belum ada akun.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
