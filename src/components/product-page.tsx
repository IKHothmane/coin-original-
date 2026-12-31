"use client";
import {SizeGuide} from "./size-guide";
import {recordRecentlyViewed} from "@/lib/products/recently-viewed";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Truck,
  Ruler,
  Zap,
} from "lucide-react";
import {
  DesktopTopBar,
  MobileTopBar,
  MobileDrawer,
  StorefrontProductCard,
} from "@/components/homepage-sections";
import type { CatalogProduct } from "@/components/catalog-data";
import { useStoreProduct, useStoreProducts } from "@/lib/products/storefront";
import { useCart } from "@/components/cart-context";
import { QuickOrderForm } from "@/components/quick-order-form";
import { ProductMobileView } from "@/components/product-mobile-view";
import { useFavorites } from "@/components/favorites-context";
import { getDisplaySizes } from "@/lib/products/utils";
import { useTranslation } from "@/lib/i18n/use-translation";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function badgeToneClasses(tone: NonNullable<CatalogProduct["badge"]>["tone"]) {
  if (tone === "tertiary") return "bg-red-600 text-white";
  if (tone === "error") return "bg-[#7b7b7b] text-white";
  return "bg-[#1f8f4d] text-white";
}

function parsePrice(price: string) {
  return Number(price.replace(/[^\d]/g, ""));
}

function formatPrice(value: number) {
  return `${value.toLocaleString("fr-FR")} DH`;
}

type ProductPageProps = {
  product?: CatalogProduct;
  slug?: string;
};

const roundArrow =
  "absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-md transition-colors hover:bg-[var(--primary)] hover:text-white";
const stepButton =
  "flex h-11 w-11 items-center justify-center text-[var(--foreground)] transition-colors hover:text-[var(--primary)] disabled:opacity-25";

function Accordion({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[var(--border-soft)]">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className="flex w-full items-center justify-between py-3.5 text-left md:py-4"
      >
        <span className="font-[var(--font-display)] text-sm uppercase tracking-wide md:text-base">
          {title}
        </span>
        <span
          className={cn(
            "inline-flex h-6 w-6 items-center justify-center transition-transform duration-300",
            isOpen && "rotate-180",
          )}
        >
          <ChevronRight size={16} className="rotate-90" />
        </span>
      </button>
      <div
        className={cn(
          "grid overflow-hidden transition-all duration-300",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0">
          <div className="pb-4 text-xs leading-5 text-[var(--muted)] md:text-sm md:leading-6">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPage({ product, slug }: ProductPageProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const { addToCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { product: fetchedProduct, loading: isLoadingProduct } = useStoreProduct(slug ?? product?.slug ?? "", product);
  const [selectedSizeState, setSelectedSizeState] = useState({
    productSlug: product?.slug ?? slug ?? "",
    value: product?.sizes.length === 1 ? (product.sizes[0] ?? "") : "",
  });
  const [quantityState, setQuantityState] = useState({
    productSlug: product?.slug ?? slug ?? "",
    value: 1,
  });
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [sizeErrorState, setSizeErrorState] = useState({
    productSlug: product?.slug ?? slug ?? "",
    value: false,
  });
  const [addedToCart, setAddedToCart] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!addedToCart) return;

    const timer = window.setTimeout(() => setAddedToCart(false), 2200);
    return () => window.clearTimeout(timer);
  }, [addedToCart]);

  const activeProduct = fetchedProduct;
  useEffect(()=>{if(activeProduct){
    const {name,slug,brand,price,image}=activeProduct;
    recordRecentlyViewed({name,slug,brand,price,image});
  }},[activeProduct]);

  const priceValue = useMemo(
    () => (activeProduct ? parsePrice(activeProduct.price) : 0),
    [activeProduct],
  );

  const compareValue = useMemo(
    () => (activeProduct?.compareAtPrice ? parsePrice(activeProduct.compareAtPrice) : 0),
    [activeProduct],
  );

  const savings = useMemo(
    () => (compareValue > priceValue ? compareValue - priceValue : 0),
    [compareValue, priceValue],
  );

  const {products: allProducts} = useStoreProducts();

  const recommendedProducts = useMemo(() => {
    if (!activeProduct) return [];
    return allProducts
      .filter((item) => item.slug !== activeProduct.slug)
      .slice(0, 4);
  }, [activeProduct, allProducts]);

  const handleAddToCart = (options?: { redirectToCart?: boolean }) => {
    if (!activeProduct) return;
    const cartSize = effectiveSelectedSize;
    const needsExplicitSizeSelection = activeProduct.sizes.length > 1 && !cartSize;

    if (needsExplicitSizeSelection) {
      setSizeErrorState({
        productSlug: activeProduct.slug,
        value: true,
      });
      return;
    }

    addToCart(activeProduct, cartSize, quantity, {
      replaceExisting: options?.redirectToCart,
    });
    setAddedToCart(true);
    setQuantityState({
      productSlug: activeProduct.slug,
      value: 1,
    });

    if (options?.redirectToCart) {
      router.push("/panier");
    }
  };

  if (isLoadingProduct) {
    return (
      <div className="brand-shell brand-grid min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <DesktopTopBar mobileMenuOpen={mobileMenuOpen} onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <MobileTopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <MobileDrawer mobileMenuOpen={mobileMenuOpen} onCloseMobileMenu={() => setMobileMenuOpen(false)} />
        <main className="page-with-header flex min-h-screen items-center justify-center pb-24">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Chargement du produit...
          </p>
        </main>
      </div>
    );
  }

  if (!activeProduct) {
    return (
      <div className="brand-shell brand-grid min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <DesktopTopBar mobileMenuOpen={mobileMenuOpen} onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <MobileTopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <MobileDrawer mobileMenuOpen={mobileMenuOpen} onCloseMobileMenu={() => setMobileMenuOpen(false)} />
        <main className="page-with-header flex min-h-screen flex-col items-center justify-center gap-4 px-3 pb-24 text-center md:px-5">
          <h1 className="font-[var(--font-display)] text-3xl uppercase text-[var(--foreground)]">
            Produit introuvable
          </h1>
          <p className="max-w-md text-sm text-[var(--muted)]">
            Le produit que tu cherches n&apos;existe pas ou a été retiré.
          </p>
          <Link
            href="/boutique"
            className="inline-flex items-center gap-2 border border-[var(--border-soft)] bg-[var(--surface)] px-6 py-3 font-mono text-xs uppercase text-[var(--primary)] transition-colors hover:border-[var(--primary-strong)]"
          >
            Retour à la boutique
          </Link>
        </main>
      </div>
    );
  }

  const defaultSelectedSize = activeProduct.sizes.length === 1 ? (activeProduct.sizes[0] ?? "") : "";
  const effectiveSelectedSize =
    selectedSizeState.productSlug === activeProduct.slug && activeProduct.sizes.includes(selectedSizeState.value)
      ? selectedSizeState.value
      : defaultSelectedSize;
  const quantity = quantityState.productSlug === activeProduct.slug ? quantityState.value : 1;
  const sizeError = sizeErrorState.productSlug === activeProduct.slug ? sizeErrorState.value : false;

  const mainImage = activeProduct.gallery[selectedImageIndex] ?? activeProduct.gallery[0];
  const hasMultipleImages = activeProduct.gallery.length > 1;

  return (
    <div className="brand-shell brand-grid min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <DesktopTopBar
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />
      <MobileDrawer
        mobileMenuOpen={mobileMenuOpen}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />
      <main id="top" className="page-with-header pb-28">
        <section className="w-full px-4 py-4 md:px-8 xl:px-12 md:py-8">
          <ProductMobileView
            key={activeProduct.slug}
            product={activeProduct}
            size={effectiveSelectedSize}
            sizeError={sizeError}
            added={addedToCart}
            favorite={isFavorite(activeProduct.slug)}
            onSelectSize={(value) => {
              setSelectedSizeState({ productSlug: activeProduct.slug, value });
              setSizeErrorState({ productSlug: activeProduct.slug, value: false });
            }}
            onMissingSize={() => setSizeErrorState({ productSlug: activeProduct.slug, value: true })}
            onAddToCart={() => handleAddToCart()}
            onToggleFavorite={() => toggleFavorite(activeProduct.slug, activeProduct)}
          />

          <div className="mx-auto max-w-6xl max-md:!hidden">
            <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]">
              <Link href="/" className="hover:text-[var(--primary)]">Accueil</Link>
              <ChevronRight size={12} />
              <Link href="/boutique" className="hover:text-[var(--primary)]">Boutique</Link>
              <ChevronRight size={12} />
              <span className="max-w-xs truncate font-semibold text-[var(--foreground)]">{activeProduct.name}</span>
            </nav>

            <div className="grid grid-cols-2 items-start gap-6 lg:gap-10">
              {/* Galerie */}
              <div className="sticky top-24">
                <div className="relative h-[min(60vh,440px)] overflow-hidden rounded-2xl bg-white">
                  <Image
                    src={mainImage.src}
                    alt={mainImage.alt}
                    fill
                    priority
                    sizes="50vw"
                    className="object-contain p-3"
                  />
                  {activeProduct.badge ? (
                    <span className={cn("absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider", badgeToneClasses(activeProduct.badge.tone))}>
                      {activeProduct.badge.label}
                    </span>
                  ) : null}
                  {hasMultipleImages ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedImageIndex((index) => (index === 0 ? activeProduct.gallery.length - 1 : index - 1))}
                        className={cn(roundArrow, "left-3")}
                        aria-label="Image précédente"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedImageIndex((index) => (index === activeProduct.gallery.length - 1 ? 0 : index + 1))}
                        className={cn(roundArrow, "right-3")}
                        aria-label="Image suivante"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </>
                  ) : null}
                </div>
                {hasMultipleImages ? (
                  <div className="mt-3 flex gap-2 overflow-x-auto p-0.5">
                    {activeProduct.gallery.map((image, index) => (
                      <button
                        key={`${image.src}-${index}`}
                        type="button"
                        onClick={() => setSelectedImageIndex(index)}
                        className={cn(
                          "relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-colors",
                          selectedImageIndex === index ? "border-[var(--primary)]" : "border-transparent hover:border-[var(--border-soft)]",
                        )}
                        aria-label={`Afficher ${image.alt.toLowerCase()}`}
                        aria-pressed={selectedImageIndex === index}
                      >
                        <Image src={image.src} alt={image.alt} fill sizes="80px" className="object-contain p-1" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Informations et commande */}
              <div className="space-y-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--primary)]">
                    {activeProduct.brand}
                  </p>
                  <div className="mt-1 flex items-start justify-between gap-3">
                    <h1 className="font-[var(--font-display)] text-2xl font-black leading-tight text-[var(--foreground)] lg:text-3xl">
                      {activeProduct.name}
                    </h1>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(activeProduct.slug, activeProduct)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--muted)] shadow-[var(--card-shadow)] hover:text-[var(--primary)]"
                      aria-label={isFavorite(activeProduct.slug) ? t("product.favoris_retirer") : t("product.favoris_ajouter")}
                      aria-pressed={isFavorite(activeProduct.slug)}
                    >
                      <Heart size={18} className={isFavorite(activeProduct.slug) ? "fill-[var(--primary)] text-[var(--primary)]" : ""} />
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-baseline gap-3">
                    <span className="text-3xl font-extrabold text-[var(--primary)]">{activeProduct.price}</span>
                    {savings > 0 ? (
                      <>
                        <span className="text-base text-[var(--muted)] line-through">{activeProduct.compareAtPrice}</span>
                        <span className="rounded-full bg-[var(--primary-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--primary)]">
                          Économisez {formatPrice(savings)}
                        </span>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-4 rounded-2xl bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--foreground)]">Taille</span>
                      {activeProduct.category === "Chaussures" && (
                        <>
                          <button type="button" className="co-guide" onClick={() => document.querySelector<HTMLDialogElement>("#sizes")?.showModal()}>
                            <Ruler size={14} /> Guide des tailles
                          </button>
                          <dialog id="sizes" className="co-dialog">
                            <form method="dialog"><button>Fermer ×</button></form>
                            <SizeGuide available={activeProduct.sizes} choose={(value) => {
                              setSelectedSizeState({ productSlug: activeProduct.slug, value });
                              setSizeErrorState({ productSlug: activeProduct.slug, value: false });
                              document.querySelector<HTMLDialogElement>("#sizes")?.close();
                            }} />
                          </dialog>
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {getDisplaySizes(activeProduct.category, activeProduct.sizes).map((size) => {
                        const isSelected = effectiveSelectedSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            disabled={activeProduct.soldOut || !activeProduct.sizes.includes(size)}
                            onClick={() => {
                              setSelectedSizeState({ productSlug: activeProduct.slug, value: size });
                              setSizeErrorState({ productSlug: activeProduct.slug, value: false });
                            }}
                            className={cn(
                              "h-11 min-w-12 rounded-xl border px-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:line-through disabled:opacity-35 disabled:hover:border-[var(--border-soft)]",
                              isSelected
                                ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                                : "border-[var(--border-soft)] text-[var(--foreground)] hover:border-[var(--primary)]",
                            )}
                            aria-pressed={isSelected}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                    {sizeError ? <p className="mt-2 text-xs text-red-500">Veuillez sélectionner une taille.</p> : null}
                  </div>

                  <div className="flex items-stretch gap-3">
                    <div className="flex items-center rounded-xl bg-[var(--surface-soft)]">
                      <button
                        type="button"
                        className={stepButton}
                        disabled={activeProduct.soldOut || quantity <= 1}
                        onClick={() => setQuantityState({ productSlug: activeProduct.slug, value: quantity - 1 })}
                        aria-label="Diminuer la quantité"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{quantity}</span>
                      <button
                        type="button"
                        className={stepButton}
                        disabled={activeProduct.soldOut || quantity >= 10}
                        onClick={() => setQuantityState({ productSlug: activeProduct.slug, value: quantity + 1 })}
                        aria-label="Augmenter la quantité"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={activeProduct.soldOut}
                      onClick={() => handleAddToCart()}
                      className={cn(
                        "flex flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors",
                        activeProduct.soldOut
                          ? "cursor-not-allowed bg-[var(--surface-soft)] text-[var(--muted)]"
                          : addedToCart
                            ? "bg-green-600 text-white"
                            : "bg-[var(--primary)] text-white hover:opacity-90",
                      )}
                    >
                      {activeProduct.soldOut ? "Rupture de stock" : addedToCart ? (
                        <><Check size={16} /> Ajouté au panier</>
                      ) : (
                        <><ShoppingCart size={16} /> Ajouter au panier</>
                      )}
                    </button>
                  </div>

                  {activeProduct.soldOut ? null : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAddToCart({ redirectToCart: true })}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border max-lg:hidden border-[var(--foreground)] text-sm font-bold text-[var(--foreground)] transition-colors hover:bg-[var(--foreground)] hover:text-[var(--background)]"
                      >
                        <Zap size={15} /> Commander maintenant
                      </button>
                      <QuickOrderForm
                        key={activeProduct.slug}
                        product={activeProduct}
                        size={effectiveSelectedSize}
                        quantity={quantity}
                        onMissingSize={() => setSizeErrorState({ productSlug: activeProduct.slug, value: true })}
                      />
                    </>
                  )}
                </div>

                <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
                  <Truck size={17} className="shrink-0 text-[var(--primary)]" />
                  Paiement à la livraison partout au Maroc · 24h - 72h
                </p>

                <div>
                  {activeProduct.description ? (
                    <Accordion title="Description" defaultOpen>
                      {activeProduct.description}
                    </Accordion>
                  ) : null}
                  <Accordion title="Informations produit">
                    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
                      <dt>Marque</dt><dd className="text-right font-bold text-[var(--foreground)]">{activeProduct.brand}</dd>
                      <dt>Catégorie</dt><dd className="text-right font-bold text-[var(--foreground)]">{activeProduct.category}</dd>
                      <dt>Référence</dt><dd className="text-right font-bold text-[var(--foreground)]">CO-{activeProduct.slug.toUpperCase().slice(0, 8)}</dd>
                    </dl>
                  </Accordion>
                </div>
              </div>
            </div>
          </div>
        </section>

        {recommendedProducts.length > 0 ? (
          <section className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-12 xl:px-0">
            <div className="mb-4 flex items-end justify-between">
              <h2 className="font-[var(--font-display)] text-xl font-black text-[var(--foreground)] md:text-2xl">
                Tu vas aimer aussi
              </h2>
              <Link href="/boutique" className="text-sm font-bold text-[var(--primary)]">
                Voir tout →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">
              {recommendedProducts.map((product) => (
                <StorefrontProductCard key={product.slug} product={product} />
              ))}
            </div>
          </section>
        ) : null}

      </main>
    </div>
  );
}
