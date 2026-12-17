import Link from "next/link";
import AppHeader from "@/components/AppHeader";

export default function UnauthorizedPage() {
  return <><AppHeader staff /><main className="mx-auto max-w-3xl px-6 py-24"><h1 className="h2">Akses tidak tersedia.</h1><p className="my-8">Akun Anda tidak memiliki izin untuk membuka bagian portal hotel ini.</p><Link className="btn" href="/">Kembali ke situs hotel</Link></main></>;
}
