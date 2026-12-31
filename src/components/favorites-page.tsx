"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { StorefrontProductCard } from "@/components/homepage-sections";
import { Frame } from "@/components/homepage";
import { useFavorites } from "@/components/favorites-context";
import { useTranslation } from "@/lib/i18n/use-translation";
import { useStoreProducts } from "@/lib/products/storefront";

export function FavoritesPage() {
  const { t, lang } = useTranslation();
  const { slugs, isReady, clearFavorites } = useFavorites();
  const catalog = useStoreProducts();
  const bySlug = new Map(catalog.products.map(product => [product.slug, product]));
  const products = slugs.flatMap(slug => bySlug.has(slug) ? [bySlug.get(slug)!] : []);
  const loading = !isReady || (catalog.loading && slugs.length > 0);

  return (
    <Frame title={t("favoris.title")}>
      <div className="space-y-4 pb-24 md:pb-6" dir={lang === "ar" ? "rtl" : "ltr"}>
        {loading ? (
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4" aria-label={t("favoris.chargement")}>
            {[0, 1].map((i) => (
              <div key={i} className="h-52 animate-pulse rounded-2xl bg-[var(--surface)]" />
            ))}
          </div>
        ) : products.length ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[var(--muted)]">
                {products.length} {lang === "ar" ? "منتج" : products.length > 1 ? "articles" : "article"}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(lang === "ar" ? "إفراغ المفضلة؟" : "Vider tous les favoris ?")) clearFavorites();
                }}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-[var(--surface)] px-3 text-sm font-semibold text-[var(--muted)]"
              >
                <Trash2 size={15} aria-hidden="true" />
                {t("favoris.vider")}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
              {products.map((product) => (
                <StorefrontProductCard key={product.slug} product={product} />
              ))}
            </div>
            <Link
              href="/boutique"
              className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-sm font-semibold !text-white"
            >
              <ShoppingBag size={17} aria-hidden="true" />
              {t("favoris.boutique")}
            </Link>
          </>
        ) : (
          <div className="rounded-3xl bg-[var(--surface)] px-6 py-14 text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
              <Heart size={34} aria-hidden="true" />
            </span>
            <p className="mt-5 text-lg font-bold text-[var(--foreground)]">{t("favoris.empty")}</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--muted)]">{t("favoris.description")}</p>
            <Link
              href="/boutique"
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--primary)] px-6 text-sm font-semibold !text-white"
            >
              <ShoppingBag size={17} aria-hidden="true" />
              {t("favoris.boutique")}
            </Link>
          </div>
        )}
      </div>
    </Frame>
  );
}
