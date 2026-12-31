"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { ClothingRailHero } from "@/components/ui/product-rail-gallery";
import {
  ArrowRight,
  Check,
  Heart,
  Plus,
  RotateCcw,
  ShieldCheck,
  Truck,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart-context";
import { useFavorites } from "@/components/favorites-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import type { CatalogProduct } from "@/components/catalog-data";
import {
  featureItems,
  homeCategories,
  type FeatureItem,
} from "@/components/homepage-data";
import { useStoreProducts } from "@/lib/products/storefront";
import { readRecentlyViewed, type RecentlyViewedProduct } from "@/lib/products/recently-viewed";
import { useTranslation } from "@/lib/i18n/use-translation";
import { getProductHref } from "@/lib/products/links";

type MenuActionProps = {
  mobileMenuOpen: boolean;
  onOpenMobileMenu: () => void;
  onCloseMobileMenu: () => void;
};

/* ---------------------------------------------------------------- */
/* Logo                                                              */
/* ---------------------------------------------------------------- */

export function ThemeLogo({
  width,
  height,
  className = "",
  priority = false,
}: {
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  const hasFixedSize = width != null && height != null;
  const sizeLabel = hasFixedSize ? `${Math.max(width, height)}px` : "100vw";

  return (
    <span
      className={`relative overflow-hidden ${hasFixedSize ? "inline-block shrink-0" : "block size-full"} ${className}`}
      style={hasFixedSize ? { width, height } : undefined}
    >
      <Image
        src="/bloc212-mark.png"
        alt=""
        aria-hidden="true"
        fill
        sizes={sizeLabel}
        className="object-cover"
        priority={priority}
      />
    </span>
  );
}

function BrandLogo({ imageSize = 44 }: { imageSize?: number }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="BLOC 212">
      <ThemeLogo
        width={imageSize}
        height={imageSize}
        className="rounded-full"
        priority
      />
      <span className="roca-display text-xl leading-none text-white sm:text-2xl">
        BLOC<span className="text-[#e30613]">212</span>
      </span>
    </Link>
  );
}

type NavLink = {
  href: string;
  labelKey: string;
};

export const siteNavLinks: NavLink[] = [
  { href: "/", labelKey: "nav.accueil" },
  { href: "/boutique", labelKey: "nav.boutique" },
  { href: "/boutique?category=Chaussures", labelKey: "nav.chaussures" },
  { href: "/boutique?category=Vetements", labelKey: "nav.vetements" },
  { href: "/boutique?category=Accessoires", labelKey: "nav.accessoires" },
  { href: "/boutique?badge=Nouveaute", labelKey: "nav.nouveautes" },
  { href: "/boutique?promo=1", labelKey: "nav.promotions" },
  { href: "/favoris", labelKey: "nav.favoris" },
  { href: "/suivi", labelKey: "nav.suivi" },
  { href: "/contact", labelKey: "nav.contact" },
];

function isNavActive(pathname: string, href: string) {
  const path = href.split("?")[0];
  if (path === "/") return pathname === "/";
  if (href.includes("?")) return false;
  return pathname === path || pathname.startsWith(`${path}/`);
}

/* ---------------------------------------------------------------- */
/* Recherche avec suggestions                                        */
/* ---------------------------------------------------------------- */

export { DesktopTopBar, MobileTopBar } from "./mobile-nav";

export function MobileDrawer({
  mobileMenuOpen,
  onCloseMobileMenu,
}: Pick<MenuActionProps, "mobileMenuOpen" | "onCloseMobileMenu">) {
  const { t } = useTranslation();
  const pathname = usePathname() ?? "/";

  if (!mobileMenuOpen) {
    return null;
  }

  return (
    <div
      id="mobile-menu"
      className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-[2px]"
      onClick={onCloseMobileMenu}
    >
      <aside
        className="mr-auto flex h-full w-[82%] max-w-[320px] flex-col border-r border-[var(--header-border)] bg-[var(--header-bg)] text-[var(--header-fg)] shadow-[0_0_40px_rgba(0,0,0,0.5)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--header-border)] px-4">
          <span className="roca-display text-xl text-white">
            BLOC <span className="text-[var(--primary)]">212</span>
          </span>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--header-border)] text-[var(--header-fg)]"
            aria-label={t("nav.fermer_menu")}
            onClick={onCloseMobileMenu}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-5">
          <nav className="flex flex-col gap-1" aria-label="Navigation mobile">
            {siteNavLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={onCloseMobileMenu}
                className={`rounded-lg px-3 py-3 text-sm font-bold uppercase tracking-[0.08em] transition-colors ${
                  isNavActive(pathname, link.href)
                    ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                    : "text-[#d7d7dc] hover:bg-[var(--header-soft)] hover:text-[var(--primary)]"
                }`}
              >
                {t(link.labelKey)}
              </Link>
            ))}
          </nav>

          <div className="mt-auto space-y-3">
            <div className="rounded-xl border border-[var(--header-border)] bg-[var(--header-soft)] p-3">
              <p className="mb-2.5 text-[10px] uppercase tracking-[0.14em] text-[#9a9aa0]">
                {t("nav.langue")}
              </p>
              <LanguageSwitcher />
            </div>
            <div className="rounded-xl border border-[var(--header-border)] bg-[var(--header-soft)] p-3">
              <p className="mb-2.5 text-[10px] uppercase tracking-[0.14em] text-[#9a9aa0]">
                {t("nav.theme")}
              </p>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

export function BottomDock({
  mobileMenuOpen: _mobileMenuOpen,
  onOpenMobileMenu: _onOpenMobileMenu,
}: Pick<MenuActionProps, "mobileMenuOpen" | "onOpenMobileMenu">) {
  return null;
}

/** Le pied de page global est rendu par FooterWrapper ; cet export est
 *  conserve pour compatibilite avec les pages qui l'importent encore. */
export function SiteFooter() {
  return null;
}

/* ---------------------------------------------------------------- */
/* Hero de l’accueil */

const looks = [
  ["bone-tee", "T-shirt écru", "تي شيرت عاجي"],
  ["cc-graphic", "T-shirt graphique", "تي شيرت بطبعة"],
  ["oxford-sky", "Chemise bleu ciel", "قميص أزرق سماوي"],
  ["cardigan-olive", "Cardigan olive", "كارديغان زيتوني"],
  ["hoodie-heather", "Sweat à capuche", "سويت شيرت بغطاء رأس"],
  ["sweat-lilac", "Sweat lilas", "سويت شيرت بنفسجي فاتح"],
  ["polo-forest", "Polo vert forêt", "بولو أخضر داكن"],
  ["henley-brick", "Henley brique", "قميص هنلي بلون الطوب"],
  ["breton", "Marinière", "قميص مخطط"],
  ["oversized-ochre", "T-shirt oversize", "تي شيرت واسع"],
];

export function HeroSection() {
  const { lang } = useTranslation();
  const arabic = lang === "ar";
  const items = useMemo(() => looks.map(([id, fr, ar]) => ({
    id,
    name: arabic ? ar : fr,
    image: "/rail/" + id + "-image.webp",
    sideImage: "/rail/" + id + "-sideImage.webp",
    backImage: "/rail/" + id + "-backImage.webp",
  })), [arabic]);

  return (
    <ClothingRailHero
      items={items}
      hanger="none"
      autoplay
      eyebrow="BLOC 212"
      heading={arabic ? "إلهام ستريت وير" : "Inspirations streetwear"}
      caption={arabic ? "اختر قطعة لرؤيتها عن قرب" : "Sélectionne une pièce pour la voir de près"}
      labels={arabic
        ? { front: "الأمام", back: "الخلف", close: "إغلاق", show: "عرض" }
        : { front: "Face", back: "Dos", close: "Fermer", show: "Voir" }}
      action={
        <Link href="/boutique?category=Vetements" className="inline-flex items-center gap-3 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-bold text-black transition-colors hover:bg-[var(--accent)]">
          {arabic ? "اكتشف الملابس" : "Découvrir les vêtements"}
          <ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" />
        </Link>
      }
    />
  );
}

/* Bandeau de garanties                                              */
/* ---------------------------------------------------------------- */

const featureIcons: Record<FeatureItem["icon"], typeof Truck> = {
  truck: Truck,
  payment: Wallet,
  shield: ShieldCheck,
  returns: RotateCcw,
};

export function FeaturesStrip() {
  const { t } = useTranslation();

  return (
    <section className="container-site relative z-10 -mt-6 sm:-mt-8">
      <div className="surface-panel p-4 sm:p-5 lg:p-6">
        <div className="flex gap-4 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-4 lg:overflow-visible lg:gap-6">
        {featureItems.map((item) => {
          const Icon = featureIcons[item.icon];
          return (
            <div key={item.icon} className="flex min-w-[220px] shrink-0 items-center gap-3.5 sm:min-w-[240px] lg:min-w-0">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                <Icon size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-extrabold uppercase tracking-[0.05em] text-[var(--foreground)]">
                  {t(item.titleKey)}
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">{t(item.subKey)}</p>
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* Categories                                                        */
/* ---------------------------------------------------------------- */

export function HomeCategoriesSection() {
  const { t } = useTranslation();

  return (
    <section id="categories" className="container-site py-10 md:py-14">
      <div className="section-head">
        <h2 className="section-title text-[var(--foreground)]">{t("sections.categories")}</h2>
        <Link href="/boutique" className="section-link">
          {t("sections.voir_categories")}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-6 lg:overflow-visible lg:gap-4 lg:pb-0">
        {homeCategories.map((category, index) => (
          <Link
            key={category.title}
            href={category.href}
            className="group flex w-[118px] shrink-0 flex-col items-center rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] p-3 shadow-[var(--card-shadow)] transition-all hover:-translate-y-1 hover:border-[var(--primary)] hover:shadow-[0_12px_32px_rgba(227,6,19,0.12)] sm:w-[132px] md:p-4 lg:w-auto"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[var(--surface-soft)]">
              <Image
                src={category.image}
                alt={category.title}
                fill
                priority={index === 0}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <span className="mt-3 text-center text-[11px] font-extrabold uppercase tracking-[0.06em] text-[var(--foreground)] sm:text-xs">
              {category.title}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* Marques                                                           */
/* ---------------------------------------------------------------- */

const brandLogos = [
  { src: "/zara.png", alt: "Zara" },
  { src: "/puma.png", alt: "Puma" },
  { src: "/nike.png", alt: "Nike" },
  { src: "/new.png", alt: "New Balance" },
  { src: "/adidas.png", alt: "Adidas" },
];

const brandLogosLoop = [...brandLogos, ...brandLogos];

function BrandWordmark({ src, alt }: { src: string; alt: string }) {

  return (
    <span className="inline-flex h-16 w-36 flex-shrink-0 items-center justify-center md:h-20 md:w-44">
      <Image
        src={src}
        alt={alt}
        width={176}
        height={80}
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export function BrandsSection() {
  return (
    <section className="container-site pb-10 md:pb-14">
      <div className="partners-marquee relative overflow-hidden rounded-xl bg-white py-4">
        <div className="animate-marquee flex items-center gap-10 px-6 md:gap-14">
          {brandLogosLoop.map((brand, index) => (
            <BrandWordmark key={`${brand.alt}-${index}`} src={brand.src} alt={brand.alt} />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-white to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-white to-transparent" />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* Cartes produit                                                    */
/* ---------------------------------------------------------------- */

function parsePrice(value: string): number | null {
  const digits = value.replace(/[^0-9.]/g, "");
  if (!digits) return null;
  const parsed = Number(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function discountPercent(product: CatalogProduct): string | null {
  if (!product.compareAtPrice) return null;
  const price = parsePrice(product.price);
  const compareAt = parsePrice(product.compareAtPrice);
  if (!price || !compareAt || compareAt <= price) return null;
  return `-${Math.round((1 - price / compareAt) * 100)}%`;
}

export function StorefrontProductCard({
  product,
  showWishlist = true,
}: {
  product: CatalogProduct;
  showWishlist?: boolean;
}) {
  const { t } = useTranslation();
  const { isFavorite, toggleFavorite } = useFavorites();
  const discount = discountPercent(product);
  const favoriteActive = isFavorite(product.slug);
  const { addToCart } = useCart();
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1500);
    return () => window.clearTimeout(timer);
  }, [added]);

  const add = (size: string) => {
    addToCart(product, size);
    setSizePickerOpen(false);
    setAdded(true);
  };

  return (
    <article className="product-card relative">
      {showWishlist ? (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleFavorite(product.slug, product);
          }}
          className="wishlist-btn absolute right-2.5 top-2.5 z-10"
          aria-label={favoriteActive ? t("product.favoris_retirer") : t("product.favoris_ajouter")}
          title={favoriteActive ? t("product.favoris_retirer") : t("product.favoris_ajouter")}
        >
          <Heart
            size={15}
            className={favoriteActive ? "fill-[#e30613] text-[#e30613]" : ""}
          />
        </button>
      ) : null}
      <Link href={getProductHref(product.slug)} className="group flex h-full flex-col">
        <div className="product-card__media">
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover"
          />
          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
            {product.soldOut ? (
              <span className="badge-pill badge-pill--soldout">{t("product.rupture_stock")}</span>
            ) : discount ? (
              <span className="badge-pill badge-pill--promo">{discount}</span>
            ) : product.badge ? (
              <span className="badge-pill badge-pill--new">{product.badge.label}</span>
            ) : null}
          </div>
        </div>
        <div className="product-card__body">
          <h3 className="product-card__name text-[var(--foreground)]">{product.name}</h3>
          <p className="product-card__meta">{product.brand}</p>
          <div className="product-card__footer">
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 whitespace-nowrap">
              <span className="price">{product.price}</span>
              {product.compareAtPrice ? (
                <span className="price--old">{product.compareAtPrice}</span>
              ) : null}
            </span>
            {/* Reserve la place du bouton "+", pose hors du lien. */}
            <span className="h-8 w-8 shrink-0" aria-hidden="true" />
          </div>
        </div>
      </Link>
      {sizePickerOpen ? (
        <div
          role="group"
          aria-label={t("product.taille_label")}
          className="absolute inset-x-2 bottom-14 z-10 flex flex-wrap justify-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] p-2 shadow-lg"
        >
          <p className="w-full text-center text-xs text-[var(--muted)]">{t("product.taille_label")}</p>
          {product.sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => add(size)}
              className="min-h-9 min-w-9 rounded-lg border border-[var(--border-soft)] px-2 text-sm font-semibold text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
            >
              {size}
            </button>
          ))}
        </div>
      ) : null}
      {product.soldOut ? null : (
        <button
          type="button"
          onClick={() => {
            if (product.sizes.length > 1) setSizePickerOpen((open) => !open);
            else add(product.sizes[0] ?? "");
          }}
          className="absolute bottom-2.5 right-2.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)] text-white transition-transform active:scale-90"
          aria-label={`${t("product.ajout_rapide")} : ${product.name}`}
          aria-expanded={product.sizes.length > 1 ? sizePickerOpen : undefined}
          title={t("product.ajout_rapide")}
        >
          {added ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
        </button>
      )}
    </article>
  );
}

function useCatalogProducts() {
  return useStoreProducts().products;
}

function ProductRailGrid({ products }: { products: CatalogProduct[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {products.map((product) => (
        <StorefrontProductCard key={product.slug} product={product} />
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Offres flash + compte a rebours                                   */
/* ---------------------------------------------------------------- */

function useCountdownToMidnight() {
  const [remaining, setRemaining] = useState("--:--:--");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      const diff = Math.max(0, end.getTime() - now.getTime());
      const hours = Math.floor(diff / 3_600_000);
      const minutes = Math.floor((diff % 3_600_000) / 60_000);
      const seconds = Math.floor((diff % 60_000) / 1000);
      const pad = (n: number) => String(n).padStart(2, "0");
      setRemaining(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return remaining;
}

export function FlashOffersSection() {
  const { t } = useTranslation();
  const products = useCatalogProducts();
  const countdown = useCountdownToMidnight();
  const offers = products.filter((product) => product.compareAtPrice).slice(0, 4);

  if (offers.length === 0) return null;

  return (
    <section className="container-site pb-10 md:pb-14">
      <div className="section-head">
        <h2 className="section-title flex items-center gap-2 text-[var(--foreground)]">
          <Zap size={22} className="text-[var(--primary)]" aria-hidden="true" />
          {t("sections.flash")}
        </h2>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-[var(--muted)] sm:inline">{t("sections.fin_dans")}</span>
          <span className="rounded-lg bg-[#17171a] px-2.5 py-1.5 font-mono text-xs font-bold tracking-[0.1em] text-white">
            {countdown}
          </span>
          <Link href="/boutique" className="section-link">
            {t("sections.voir_tout")}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <ProductRailGrid products={offers} />
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* Nouveautes / Populaires / Recemment consultes                     */
/* ---------------------------------------------------------------- */

export function NewArrivalsSection() {
  const { t } = useTranslation();
  const products = useCatalogProducts();
  const arrivals = products.filter((product) => product.badge?.label === "Nouveaute").slice(0, 4);
  const fallback = products.filter((product) => !product.soldOut).slice(0, 4);
  const list = arrivals.length > 0 ? arrivals : fallback;

  if (list.length === 0) return null;

  return (
    <section className="container-site pb-10 md:pb-14">
      <div className="section-head">
        <h2 className="section-title text-[var(--foreground)]">{t("sections.nouveautes")}</h2>
        <Link href="/boutique?badge=Nouveaute" className="section-link">
          {t("sections.voir_tout")}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <ProductRailGrid products={list} />
    </section>
  );
}

export function PopularProductsSection() {
  const { t } = useTranslation();
  const products = useCatalogProducts();
  const list = products.slice(0, 4);

  if (list.length === 0) return null;

  return (
    <section className="container-site pb-10 md:pb-14">
      <div className="section-head">
        <h2 className="section-title text-[var(--foreground)]">{t("sections.populaires")}</h2>
        <Link href="/boutique" className="section-link">
          {t("sections.voir_tout")}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <ProductRailGrid products={list} />
    </section>
  );
}

export function RecentlyViewedSection() {
  const { t } = useTranslation();
  const [items, setItems] = useState<RecentlyViewedProduct[]>([]);

  useEffect(() => {
    setItems(readRecentlyViewed());
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="container-site pb-10 md:pb-14">
      <div className="section-head">
        <h2 className="section-title text-[var(--foreground)]">{t("sections.recents")}</h2>
        <Link href="/boutique" className="section-link">
          {t("sections.voir_tout")}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-6">
        {items.slice(0, 6).map((item) => (
          <Link
            key={item.slug}
            href={getProductHref(item.slug)}
            className="group flex flex-col rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] p-2.5 shadow-[var(--card-shadow)] transition-all hover:-translate-y-1 hover:border-[var(--primary)]"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[var(--surface-soft)]">
              <Image
                src={item.image}
                alt={item.name}
                fill
                sizes="(max-width: 640px) 50vw, 16vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <span className="mt-2 line-clamp-1 text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--foreground)]">
              {item.name}
            </span>
            <span className="price text-xs">{item.price}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* Alias de compatibilite (anciens imports)                          */
/* ---------------------------------------------------------------- */

export { BrandsSection as PartnersSection };
export { FlashOffersSection as ShopSection };
export { HomeCategoriesSection as CategoriesSection };

export function TrustSection() {
  return null;
}

/* Icones re-exportees pour les pages existantes */
