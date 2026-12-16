import { notFound } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import PaymentCheckout from "@/components/PaymentCheckout";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PaymentPage({ params }: { params: Promise<{ reservationId: string }> }) {
  await requireUser();
  const { reservationId: rawId } = await params;
  const reservationId = Number(rawId);
  if (!/^[1-9]\d*$/.test(rawId) || !Number.isSafeInteger(reservationId)) notFound();

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-7xl px-6 py-16">
        <PaymentCheckout reservationId={reservationId} />
      </main>
    </>
  );
}
