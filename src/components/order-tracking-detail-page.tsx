"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Check, MessageCircle, Package, PhoneCall, ShoppingBag, Truck, X } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/orders/types";
import { api, errorMessage } from "@/lib/api";
import { getWhatsAppHref } from "@/lib/contact";
import {
  BottomDock,
  DesktopTopBar,
  MobileDrawer,
  MobileTopBar,
} from "@/components/homepage-sections";

export function TrackingShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [mobileMenuOpen]);

  return (
    <div className="brand-shell min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <DesktopTopBar mobileMenuOpen={mobileMenuOpen} onOpenMobileMenu={() => setMobileMenuOpen(true)} />
      <div className="md:hidden">
        <MobileTopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
      </div>
      <MobileDrawer mobileMenuOpen={mobileMenuOpen} onCloseMobileMenu={() => setMobileMenuOpen(false)} />
      <BottomDock mobileMenuOpen={mobileMenuOpen} onOpenMobileMenu={() => setMobileMenuOpen(true)} />
      <main className="page-with-header">
        <section className="mx-auto w-full max-w-lg space-y-3 px-4 pb-28 pt-5 md:py-12">{children}</section>
      </main>
    </div>
  );
}

export const trackingCard = "rounded-2xl bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]";

const statusLabels: Record<OrderStatus, string> = {
  pending: "Nouvelle",
  waiting: "En attente",
  processing: "Confirmée",
  shipped: "En cours de livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

const steps = [
  { status: "pending", icon: Check, title: "Commande reçue", text: "Nous allons vous appeler pour la confirmer." },
  { status: "processing", icon: PhoneCall, title: "Commande confirmée", text: "Nous préparons votre colis." },
  { status: "shipped", icon: Truck, title: "En cours de livraison", text: "Votre colis est en route." },
  { status: "delivered", icon: Package, title: "Livrée", text: "Merci pour votre confiance." },
] as const;

const price = (value: number) => `${value.toLocaleString("fr-FR")} DH`;

export function OrderTrackingDetailPage({ orderId }: { orderId: string }) {
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shortReference = orderId.slice(0, 8).toUpperCase();

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function refresh() {
      try {
        const data = await api<{ order: Order }>(`orders/${encodeURIComponent(orderId)}`);
        if (cancelled) return;
        setOrder(data.order);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setError(errorMessage(loadError, "Erreur de suivi."));
      }
      setLoading(false);
      timer = setTimeout(refresh, 15_000);
    }

    refresh();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orderId]);

  const cancelled = order?.status === "cancelled";
  // « En attente » reste sur la première étape : la commande n'est pas encore confirmée.
  const waiting = order?.status === "waiting";
  const current = waiting ? 0 : order ? steps.findIndex((step) => step.status === order.status) : -1;

  return (
    <TrackingShell>
      <div className="flex items-center gap-3">
        <Link
          href="/suivi"
          aria-label="Retour"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] shadow-[var(--card-shadow)]"
        >
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="font-[var(--font-display)] text-xl font-black">Suivi de commande</h1>
          <p className="text-xs text-[var(--muted)]">#{shortReference}</p>
        </div>
        {order ? (
          <span
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${
              cancelled
                ? "bg-red-600 text-white"
                : order.status === "delivered"
                  ? "bg-green-600 text-white"
                  : "bg-[var(--primary-soft)] text-[var(--primary)]"
            }`}
          >
            {statusLabels[order.status]}
          </span>
        ) : null}
      </div>

      {loading ? <p className={`${trackingCard} text-sm text-[var(--muted)]`}>Chargement du suivi...</p> : null}

      {error ? (
        <div role="alert" className={`${trackingCard} flex items-start gap-3 text-sm`}>
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
          <div>
            <p className="font-bold">{error}</p>
            {order ? null : (
              <>
                <p className="mt-1 text-[var(--muted)]">Vérifiez que la référence est complète.</p>
                <Link href="/suivi" className="mt-3 inline-block font-bold text-[var(--primary)]">
                  Saisir une autre référence
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}

      {order ? (
        <>
          {cancelled ? (
            <div className={`${trackingCard} flex items-center gap-3 text-sm`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white">
                <X size={18} aria-hidden="true" />
              </span>
              <p>Cette commande a été annulée. Une question ? Écrivez-nous sur WhatsApp.</p>
            </div>
          ) : (
            <ol className={trackingCard}>
              {steps.map(({ status, icon: Icon, title, text }, index) => {
                const done = index < current || order.status === "delivered";
                const active = !done && index === current;
                return (
                  <li key={status} className="relative flex gap-3 pb-6 last:pb-0" aria-current={active ? "step" : undefined}>
                    {index < steps.length - 1 ? (
                      <span
                        className={`absolute bottom-0 left-[19px] top-10 w-0.5 ${done ? "bg-green-600" : "bg-[var(--border-soft)]"}`}
                        aria-hidden="true"
                      />
                    ) : null}
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        done
                          ? "bg-green-600 text-white"
                          : active
                            ? "bg-[var(--primary)] text-white ring-4 ring-[var(--primary-soft)]"
                            : "bg-[var(--surface-soft)] text-[var(--muted)]"
                      }`}
                    >
                      {done ? <Check size={18} aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}
                    </span>
                    <div className="pt-0.5">
                      <p className={`text-sm font-bold ${done || active ? "" : "text-[var(--muted)]"}`}>{title}</p>
                      {active || (status === "delivered" && done) ? (
                        <p className="text-xs text-[var(--muted)]">
                          {waiting ? "En attente de votre confirmation : nous essayons de vous joindre." : text}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <div className={trackingCard}>
            <p className="mb-3 flex items-center gap-2 text-sm font-bold">
              <ShoppingBag size={16} className="text-[var(--primary)]" aria-hidden="true" /> Votre commande
            </p>
            <ul className="space-y-3">
              {order.items.map((item, index) => (
                <li key={`${item.id}-${index}`} className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-white object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.name}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {item.size ? `Taille ${item.size} · ` : ""}Qté {item.quantity}
                    </p>
                  </div>
                  <p className="whitespace-nowrap text-sm font-bold">{price(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-baseline justify-between border-t border-[var(--border-soft)] pt-3">
              <span className="text-sm font-bold">Total à payer à la livraison</span>
              <span className="whitespace-nowrap text-xl font-extrabold text-[var(--primary)]">{price(order.total)}</span>
            </div>
          </div>

          <div className={`${trackingCard} text-sm`}>
            <p className="text-xs text-[var(--muted)]">Livraison à</p>
            <p className="mt-1 font-bold">{order.customer.fullName}</p>
            <p className="text-[var(--muted)]">
              {[order.customer.address, order.customer.city].filter(Boolean).join(", ")}
            </p>
            <p className="text-[var(--muted)]">{order.customer.phone}</p>
            <p className="mt-3 text-xs text-[var(--muted)]">
              Mise à jour : {new Date(order.updatedAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          </div>
        </>
      ) : null}

      <a
        href={getWhatsAppHref(`Bonjour, à propos de ma commande #${shortReference}`)}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn--outline w-full"
      >
        <MessageCircle size={16} aria-hidden="true" /> Nous écrire sur WhatsApp
      </a>
    </TrackingShell>
  );
}
