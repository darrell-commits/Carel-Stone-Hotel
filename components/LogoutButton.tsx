"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  async function logout() {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) throw new Error("Tidak dapat keluar dari akun.");
    router.push("/");
  }
  return <button className="underline underline-offset-4" onClick={() => void logout()}>Keluar</button>;
}
