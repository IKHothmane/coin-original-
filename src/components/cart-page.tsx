"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { Frame } from "@/components/homepage";
import { useCart } from "@/components/cart-context";

function formatPrice(value: number) {
  return `${value.toLocaleString("fr-FR")} DH`;
}

const card = "rounded-2xl bg-[var(--surface)] shadow-[var(--card-shadow)]";
const step = "flex h-10 w-10 items-center justify-center disabled:opacity-30";

export function CartPage() {
  const { items, isReady, updateQuantity, removeFromCart, cartTotal, clearCart } = useCart();
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <Frame title="Mon panier">
      <div className="pb-24 md:pb-6">
        {!isReady ? (
          <div className="space-y-2.5" aria-label="Chargement du panier">
            {[0, 1].map((i) => (
              <div key={i} className={`${card} h-28 animate-pulse`} />
            ))}
          </div>
        ) : !items.length ? (
          <div className={`${card} px-6 py-14 text-center`}>
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
              <ShoppingBag size={34} aria-hidden="true" />
            </span>
            <p className="mt-5 text-lg font-bold text-[var(--foreground)]">Ton panier est vide</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--muted)]">
              Ajoute des produits depuis la boutique pour commencer ta commande.
            </p>
            <Link
              href="/boutique"
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--primary)] px-6 text-sm font-semibold !text-white"
            >
              <ShoppingBag size={17} aria-hidden="true" />
              Découvrir la boutique
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-[var(--muted)]">
                  {itemCount} article{itemCount > 1 ? "s" : ""}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Vider le panier ?")) clearCart();
                  }}
                  className={`${card} flex h-10 items-center gap-1.5 px-3 text-sm font-semibold text-[var(--muted)]`}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Vider
                </button>
              </div>

              {items.map((item) => (
                <article key={item.id} className={`${card} flex gap-3 p-3`}>
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-soft)]">
                    <Image src={item.image} alt={item.name} fill sizes="96px" className="object-cover" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="!m-0 line-clamp-2 text-sm font-bold leading-snug text-[var(--foreground)]">
                          {item.name}
                        </h2>
                        <p className="text-xs text-[var(--muted)]">
                          {item.size ? `Taille ${item.size} · ` : ""}
                          {formatPrice(item.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:text-red-600"
                        aria-label={`Supprimer ${item.name}`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <div className="flex items-center rounded-xl bg-[var(--surface-soft)]">
                        <button
                          type="button"
                          className={step}
                          disabled={item.quantity <= 1}
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label={`Diminuer la quantité de ${item.name}`}
                        >
                          <Minus size={14} aria-hidden="true" />
                        </button>
                        <span className="min-w-6 text-center text-sm font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          className={step}
                          disabled={item.quantity >= 10}
                          onClick={() => updateQuantity(item.id, 1)}
                          aria-label={`Augmenter la quantité de ${item.name}`}
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      </div>
                      <p className="whitespace-nowrap text-base font-bold text-[var(--price)]">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                </article>
              ))}

              <Link href="/boutique" className="block py-2 text-center text-sm font-semibold !text-[var(--primary)]">
                Continuer mes achats
              </Link>
            </section>

            <aside className={`${card} space-y-3 p-4 lg:sticky lg:top-24`}>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted)]">Sous-total</span>
                <span className="font-semibold">{formatPrice(cartTotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--muted)]">Livraison</span>
                <span className="font-semibold text-emerald-600">Gratuite</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-[var(--border-soft)] pt-3">
                <span className="text-base font-bold">Total</span>
                <span className="text-2xl font-bold text-[var(--price)]">{formatPrice(cartTotal)}</span>
              </div>
              <Link
                href="/checkout"
                className="flex h-13 min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--primary)] text-sm font-bold !text-white"
              >
                Commander
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <p className="flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
                <Truck size={15} aria-hidden="true" />
                Paiement à la livraison
              </p>
            </aside>
          </div>
        )}
      </div>
    </Frame>
  );
}
