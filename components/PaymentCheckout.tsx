"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type PaymentResponse = { mode?: string; orderId?: string; redirectUrl?: string; error?: string };

export default function PaymentCheckout({ reservationId }: { reservationId: number }) {
  const router = useRouter();
  const [orderId, setOrderId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [canRetry, setCanRetry] = useState(false);
  const started = useRef(false);

  const initializePayment = useCallback(async () => {
    setBusy(true);
    setError("");
    setCanRetry(false);
    let retryable = true;
    try {
      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId }),
      });
      const result = await response.json() as PaymentResponse;
      if (!response.ok) {
        retryable = response.status >= 500 || response.status === 429;
        throw new Error(result.error || "Pembayaran tidak dapat disiapkan.");
      }
      if (result.redirectUrl) {
        window.location.assign(result.redirectUrl);
        return;
      }
      if (result.mode === "midtrans") throw new Error("Pembayaran masih disiapkan. Silakan coba kembali sebentar lagi.");
      if (result.mode === "offline_demo" && result.orderId) {
        setOrderId(result.orderId);
        return;
      }
      throw new Error("Penyedia pembayaran tidak mengembalikan sesi checkout.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pembayaran tidak dapat disiapkan.");
      setCanRetry(retryable);
    } finally {
      setBusy(false);
    }
  }, [reservationId]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void initializePayment();
  }, [initializePayment]);

  async function completeDemoPayment() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/payments/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Pembayaran simulasi tidak dapat diselesaikan.");
      router.replace("/account/reservations");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Pembayaran simulasi tidak dapat diselesaikan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl border border-forest/10 bg-white p-8 shadow-lg shadow-forest/5">
      <p className="text-sm uppercase tracking-[.2em] text-gold">Pembayaran aman</p>
      <h1 className="h2 my-4">Pembayaran.</h1>
      <p className="mb-6 text-sm text-taupe">Reservasi #{reservationId}</p>
      {orderId ? (
        <>
          <p role="status" className="text-sm">Simulasi pembayaran siap. Tidak ada tagihan sungguhan.</p>
          <button className="btn mt-5 w-full" disabled={busy} onClick={() => void completeDemoPayment()}>
            {busy ? "Memproses…" : "Selesaikan simulasi pembayaran"}
          </button>
        </>
      ) : (
        <>
          <p role={error ? "alert" : "status"} className="text-sm">{error || "Menyiapkan pembayaran aman…"}</p>
          {error && canRetry && <button className="btn mt-5 w-full" disabled={busy} onClick={() => void initializePayment()}>
            {busy ? "Menyiapkan…" : "Coba lagi"}
          </button>}
          {error && !canRetry && <div className="mt-5 flex flex-wrap gap-3">
            <Link className="btn" href="/account/reservations">Kembali ke reservasi</Link>
            <Link className="border border-forest/20 px-5 py-3 text-sm hover:border-gold" href="/rooms">Pilih kamar lain</Link>
          </div>}
        </>
      )}
    </section>
  );
}
