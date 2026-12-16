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
        throw new Error(result.error || "Unable to initialize payment.");
      }
      if (result.redirectUrl) {
        window.location.assign(result.redirectUrl);
        return;
      }
      if (result.mode === "midtrans") throw new Error("Payment is still being prepared. Please try again shortly.");
      if (result.mode === "offline_demo" && result.orderId) {
        setOrderId(result.orderId);
        return;
      }
      throw new Error("The payment provider did not return a checkout session.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to initialize payment.");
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
      if (!response.ok) throw new Error(result.error || "Unable to complete demo payment.");
      router.replace("/account/reservations");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to complete demo payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl border border-forest/10 bg-white p-8 shadow-lg shadow-forest/5">
      <p className="text-sm uppercase tracking-[.2em] text-gold">Secure checkout</p>
      <h1 className="h2 my-4">Payment.</h1>
      <p className="mb-6 text-sm text-taupe">Reservation #{reservationId}</p>
      {orderId ? (
        <>
          <p role="status" className="text-sm">Demo payment is ready. No real charge will be made.</p>
          <button className="btn mt-5 w-full" disabled={busy} onClick={() => void completeDemoPayment()}>
            {busy ? "Processing…" : "Complete demo payment"}
          </button>
        </>
      ) : (
        <>
          <p role={error ? "alert" : "status"} className="text-sm">{error || "Preparing secure checkout…"}</p>
          {error && canRetry && <button className="btn mt-5 w-full" disabled={busy} onClick={() => void initializePayment()}>
            {busy ? "Preparing…" : "Try again"}
          </button>}
          {error && !canRetry && <div className="mt-5 flex flex-wrap gap-3">
            <Link className="btn" href="/account/reservations">Back to reservations</Link>
            <Link className="border border-forest/20 px-5 py-3 text-sm hover:border-gold" href="/rooms">Choose another room</Link>
          </div>}
        </>
      )}
    </section>
  );
}
