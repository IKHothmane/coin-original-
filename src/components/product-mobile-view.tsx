"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, Heart, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/components/cart-context";
import type { CatalogProduct } from "@/components/catalog-data";
import { QuickOrderForm } from "@/components/quick-order-form";
import { SizeGuide } from "@/components/size-guide";
import { getDisplaySizes } from "@/lib/products/utils";
import { useTranslation } from "@/lib/i18n/use-translation";

const serif = { fontFamily: "Georgia, 'Times New Roman', serif" };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-b border-[var(--border-soft)]">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm text-[var(--foreground)] [&::-webkit-details-marker]:hidden">
        {title}
        <Plus size={16} aria-hidden="true" className="transition-transform group-open:rotate-45" />
      </summary>
      <div className="pb-4 text-sm leading-6 text-[var(--muted)]">{children}</div>
    </details>
  );
}

/** Fiche produit sur telephone. A partir de 768px, la mise en page classique prend le relais. */
export function ProductMobileView({
  product,
  size,
  sizeError,
  added,
  favorite,
  onSelectSize,
  onMissingSize,
  onAddToCart,
  onToggleFavorite,
}: {
  product: CatalogProduct;
  size: string;
  sizeError: boolean;
  added: boolean;
  favorite: boolean;
  onSelectSize: (size: string) => void;
  onMissingSize: () => void;
  onAddToCart: () => void;
  onToggleFavorite: () => void;
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const { cartCount } = useCart();
  const [slide, setSlide] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const orderSheet = useRef<HTMLDialogElement>(null);
  const [quantity, setQuantity] = useState(1);
  const total = Number(product.price.replace(/[^\d]/g, "")) * quantity;
  const images = product.gallery.length ? product.gallery : [{ src: product.image, alt: product.name }];

  return (
    <div className="md:hidden">
      <header className="fixed inset-x-0 top-0 z-[80] grid h-[66px] grid-cols-[44px_1fr_44px] items-center bg-[var(--background)] px-3">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/boutique"))}
          className="flex h-11 w-11 items-center justify-center"
          aria-label="Retour"
        >
          <ChevronLeft size={24} />
        </button>
        <Link href="/" className="flex items-center justify-center gap-2 text-xl font-extrabold">
          <Image src="/bloc212-mark.png" alt="" width={34} height={34} className="rounded-lg" />
          <span>
            BLOC<span className="text-[#e30613]">212</span>
          </span>
        </Link>
        <Link href="/panier" className="relative flex h-11 w-11 items-center justify-center" aria-label="Panier">
          <ShoppingBag size={22} />
          {cartCount > 0 ? (
            <span className="absolute right-0 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--foreground)] px-1 text-[10px] text-[var(--background)]">
              {cartCount}
            </span>
          ) : null}
        </Link>
      </header>

      <div className="relative">
        <div
          ref={track}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-xl bg-[var(--surface-soft)] [scrollbar-width:none]"
          onScroll={(event) => {
            const track = event.currentTarget;
            setSlide(Math.round(Math.abs(track.scrollLeft) / track.clientWidth));
          }}
        >
          {images.map((image, index) => (
            <div key={`${image.src}-${index}`} className="relative h-[38dvh] min-h-60 max-h-[340px] w-full shrink-0 snap-center">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                priority={index === 0}
                sizes="100vw"
                className="object-contain"
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onToggleFavorite}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface)] shadow"
          aria-label={favorite ? t("product.favoris_retirer") : t("product.favoris_ajouter")}
          aria-pressed={favorite}
        >
          <Heart size={18} className={favorite ? "fill-[#e30613] text-[#e30613]" : ""} />
        </button>
      </div>

      {images.length > 1 ? (
        <div className="mt-2 flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]">
          {images.map((image, index) => (
            <button
              key={`${image.src}-${index}`}
              type="button"
              onClick={() => track.current?.children[index]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" })}
              aria-label={`Afficher ${image.alt.toLowerCase()}`}
              aria-pressed={index === slide}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white ${
                index === slide ? "border-[var(--primary)]" : "border-transparent"
              }`}
            >
              <Image src={image.src} alt="" fill sizes="64px" className="object-contain" />
            </button>
          ))}
        </div>
      ) : null}

      <h1 className="mt-4 text-2xl leading-tight text-[var(--foreground)]" style={serif}>
        {product.name}
      </h1>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="text-lg font-bold text-[var(--foreground)]">{product.price}</span>
        {product.compareAtPrice && Number(product.compareAtPrice.replace(/[^\d]/g, "")) > Number(product.price.replace(/[^\d]/g, "")) ? (
          <span className="text-sm text-[var(--muted)] line-through">{product.compareAtPrice}</span>
        ) : null}
      </p>

      {product.sizes.length ? (
        <div className="mt-4" role="group" aria-label={t("product.taille_label")}>
          <p className="mb-2 text-xs text-[var(--muted)]">{t("product.taille_label")} :</p>
          <div className="grid grid-cols-5 gap-2">
            {getDisplaySizes(product.category, product.sizes).map((value) => (
              <button
                key={value}
                type="button"
                disabled={product.soldOut || !product.sizes.includes(value)}
                onClick={() => onSelectSize(value)}
                aria-pressed={value === size}
                className={`h-11 rounded-md border text-sm disabled:text-[var(--muted)] disabled:line-through disabled:opacity-40 disabled:cursor-not-allowed ${
                  value === size
                    ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                    : "border-[var(--border-soft)] text-[var(--foreground)]"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
          {sizeError ? (
            <p role="alert" className="mt-2 text-sm text-red-500">{t("product.veuillez_taille")}</p>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        disabled={product.soldOut}
        onClick={onAddToCart}
        className={`mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-md text-xs font-bold uppercase tracking-[0.18em] text-white disabled:opacity-50 ${
          added ? "bg-green-600" : "bg-[var(--primary)]"
        }`}
      >
        {added ? <Check size={16} aria-hidden="true" /> : null}
        {product.soldOut ? t("product.rupture_stock") : added ? "Ajouté au panier" : t("product.ajout_rapide")}
      </button>

      <div className="mt-4 border-t border-[var(--border-soft)]">
        <Section title="Détails du produit">
          <p>{product.description}</p>
          <p className="mt-2">Marque : {product.brand}</p>
          <p>Catégorie : {product.category}</p>
        </Section>
        {product.category === "Chaussures" ? (
          <Section title={t("product.guide_tailles")}>
            <SizeGuide />
          </Section>
        ) : null}
        <Section title={t("product.livraison_retours_title")}>{t("product.livraison_retours")}</Section>
      </div>

      {/* Barre d'achat toujours visible ; la commande se fait dans la fenêtre. */}
      <div
        data-order-bar
        className="fixed inset-x-0 bottom-0 z-[90] flex items-center gap-3 border-t border-[var(--border-soft)] bg-[var(--surface)] px-4 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))]"
      >
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
          <Image src={images[0].src} alt="" fill sizes="56px" className="object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-[var(--muted)]">{product.name}</p>
          <p className="whitespace-nowrap text-lg font-extrabold text-[var(--foreground)]">{product.price}</p>
        </div>
        <button
          type="button"
          disabled={product.soldOut}
          onClick={() => orderSheet.current?.showModal()}
          className="h-12 shrink-0 rounded-xl bg-[var(--primary)] px-6 text-sm font-bold uppercase tracking-wider text-white disabled:opacity-50"
        >
          {product.soldOut ? t("product.rupture_stock") : "Commander"}
        </button>
      </div>

      <dialog
        ref={orderSheet}
        aria-label="Commander"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-[var(--surface)] p-0 text-[var(--foreground)] backdrop:bg-black/60"
      >
        <div className="space-y-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          <div className="flex items-center gap-3">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white">
              <Image src={images[0].src} alt={product.name} fill sizes="80px" className="object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{product.name}</p>
              <p className="text-xl font-extrabold text-[var(--primary)]">{total.toLocaleString("fr-FR")} DH</p>
            </div>
            <button
              type="button"
              onClick={() => orderSheet.current?.close()}
              aria-label="Fermer"
              className="flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-full bg-[var(--surface-soft)]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("product.taille_label")}>
              {getDisplaySizes(product.category, product.sizes).map((value) => (
                <button
                  key={value}
                  type="button"
                  disabled={!product.sizes.includes(value)}
                  onClick={() => onSelectSize(value)}
                  aria-pressed={value === size}
                  className={`h-10 min-w-11 rounded-lg border px-2 text-sm disabled:text-[var(--muted)] disabled:line-through disabled:opacity-40 disabled:cursor-not-allowed ${
                    value === size ? "border-[var(--primary)] bg-[var(--primary)] text-white" : "border-[var(--border-soft)]"
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
            <div className="ml-auto flex items-center rounded-lg bg-[var(--surface-soft)]">
              <button type="button" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)} aria-label="Diminuer la quantité" className="flex h-10 w-10 items-center justify-center disabled:opacity-25">
                <Minus size={14} />
              </button>
              <span className="w-6 text-center text-sm font-bold">{quantity}</span>
              <button type="button" disabled={quantity >= 10} onClick={() => setQuantity(quantity + 1)} aria-label="Augmenter la quantité" className="flex h-10 w-10 items-center justify-center disabled:opacity-25">
                <Plus size={14} />
              </button>
            </div>
          </div>

          <QuickOrderForm
            key={product.slug}
            product={product}
            size={size}
            quantity={quantity}
            onMissingSize={onMissingSize}
          />
        </div>
      </dialog>
    </div>
  );
}
