"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Copy, MessageCircle, Package, PhoneCall, Truck } from "lucide-react";
import {
  BottomDock,
  DesktopTopBar,
  MobileDrawer,
  MobileTopBar,
} from "@/components/homepage-sections";
import { api } from "@/lib/api";
import { getWhatsAppHref } from "@/lib/contact";
import { LAST_ORDER_STORAGE_KEY, type Order } from "@/lib/orders/types";

const steps = [
  { icon: Check, title: "Commande reçue", text: "Elle est bien enregistrée." },
  { icon: PhoneCall, title: "Confirmation", text: "Nous vous appelons pour la valider." },
  { icon: Truck, title: "Livraison", text: "Vous payez à la réception." },
];

const card = "rounded-2xl bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]";
const price = (value: number) => `${value.toLocaleString("fr-FR")} DH`;

export function MerciContent() {
  const reference = useSearchParams().get("ref");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);
  const shortReference = reference?.slice(0, 8).toUpperCase();

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!reference) return;
    let isMounted = true;
    // Le récapitulatif est un plus : la page reste valable s'il ne charge pas.
    api<{ order: Order }>(`orders/${encodeURIComponent(reference)}`)
      .then((data) => {
        if (!isMounted) return;
        setOrder(data.order);
        window.localStorage.setItem(LAST_ORDER_STORAGE_KEY, data.order.id);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [reference]);

  const copyReference = async () => {
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Presse-papiers indisponible (HTTP sur le réseau local) : rien à faire.
    }
  };

  return (
    <div className="brand-shell min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <DesktopTopBar
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />
      <div className="md:hidden">
        <MobileTopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
      </div>
      <MobileDrawer
        mobileMenuOpen={mobileMenuOpen}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />
      <BottomDock
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <main className="page-with-header">
        <section className="mx-auto w-full max-w-lg space-y-3 px-4 pb-28 pt-5 md:py-12">
          <div className="px-2 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-600 text-white">
              <Check size={32} strokeWidth={3} aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-[var(--font-display)] text-2xl font-black md:text-3xl">
              Merci pour votre commande !
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Gardez votre téléphone à portée de main, nous allons vous appeler.
            </p>
          </div>

          {reference ? (
            <div className={`${card} flex items-center justify-between gap-3`}>
              <div>
                <p className="text-xs text-[var(--muted)]">Référence</p>
                <p className="text-lg font-extrabold tracking-wide">#{shortReference}</p>
              </div>
              <button
                type="button"
                onClick={copyReference}
                className="flex items-center gap-1.5 rounded-full bg-[var(--surface-soft)] px-4 py-2 text-xs font-bold"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copiée" : "Copier"}
              </button>
            </div>
          ) : null}

          {order ? (
            <div className={card}>
              <p className="mb-3 flex items-center gap-2 text-sm font-bold">
                <Package size={16} className="text-[var(--primary)]" /> Votre commande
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
          ) : null}

          <ol className={`${card} space-y-4`}>
            {steps.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    index === 0 ? "bg-green-600 text-white" : "bg-[var(--surface-soft)] text-[var(--muted)]"
                  }`}
                >
                  <Icon size={17} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold">{title}</p>
                  <p className="text-xs text-[var(--muted)]">{text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="space-y-2 pt-1">
            {reference ? (
              <Link href={`/suivi?id=${encodeURIComponent(reference)}`} className="btn btn--primary w-full !text-white">
                Suivre ma commande
              </Link>
            ) : null}
            <a
              href={getWhatsAppHref(shortReference ? `Bonjour, à propos de ma commande #${shortReference}` : undefined)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--outline w-full"
            >
              <MessageCircle size={16} aria-hidden="true" /> Nous écrire sur WhatsApp
            </a>
            <Link href="/boutique" className="block py-2 text-center text-sm font-bold text-[var(--primary)]">
              Continuer mes achats
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
