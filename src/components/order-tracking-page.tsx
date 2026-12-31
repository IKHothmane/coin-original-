"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Clipboard, Truck } from "lucide-react";
import { OrderTrackingDetailPage, TrackingShell, trackingCard } from "@/components/order-tracking-detail-page";
import { LAST_ORDER_STORAGE_KEY } from "@/lib/orders/types";

const subscribe = () => () => {};

export function OrderTrackingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [reference, setReference] = useState("");
  const lastOrderId = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(LAST_ORDER_STORAGE_KEY),
    () => null,
  );
  const trackedOrderId = searchParams.get("id")?.trim() ?? "";
  // La référence peut être collée avec son « # ».
  const normalizedReference = reference.trim().replace(/^#/, "");

  if (trackedOrderId) {
    return <OrderTrackingDetailPage key={trackedOrderId} orderId={trackedOrderId} />;
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!normalizedReference) return;
    router.push(`/suivi?id=${encodeURIComponent(normalizedReference)}`);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setReference(text);
    } catch {
      // Presse-papiers indisponible : saisie manuelle.
    }
  };

  return (
    <TrackingShell>
      <div className="px-2 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
          <Truck size={30} aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-[var(--font-display)] text-2xl font-black">Suivi de commande</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Collez la référence copiée depuis la page de confirmation.
        </p>
      </div>

      {lastOrderId ? (
        <Link href={`/suivi?id=${encodeURIComponent(lastOrderId)}`} className={`${trackingCard} flex items-center justify-between gap-3`}>
          <span>
            <span className="block text-xs text-[var(--muted)]">Ma dernière commande</span>
            <span className="block text-lg font-extrabold">#{lastOrderId.slice(0, 8).toUpperCase()}</span>
          </span>
          <ChevronRight size={20} className="text-[var(--primary)]" />
        </Link>
      ) : null}

      <form onSubmit={handleSubmit} className={`${trackingCard} space-y-3`}>
        <div className="flex gap-2">
          <input
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Référence de commande"
            aria-label="Référence de commande"
            className="h-12 min-w-0 flex-1 rounded-xl bg-[var(--surface-soft)] px-4 text-sm outline-none placeholder:text-[var(--muted)] focus:ring-2 focus:ring-[var(--primary)]"
          />
          <button
            type="button"
            onClick={() => void handlePaste()}
            aria-label="Coller"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-soft)] hover:text-[var(--primary)]"
          >
            <Clipboard size={17} />
          </button>
        </div>
        <button type="submit" disabled={!normalizedReference} className="btn btn--primary w-full disabled:opacity-50">
          Suivre ma commande
        </button>
      </form>
    </TrackingShell>
  );
}
