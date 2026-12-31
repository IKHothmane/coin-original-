"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Ruler, Zap } from "lucide-react";
import { StorefrontProductCard } from "@/components/homepage-sections";
import type { CatalogProduct } from "@/components/catalog-data";

const categories = [
  { id: "Chaussures", fr: "Chaussures", ar: "أحذية", icon: "shoes" },
  { id: "Vetements", fr: "Vêtements", ar: "ملابس", icon: "clothes" },
  { id: "Accessoires", fr: "Accessoires", ar: "إكسسوارات", icon: "accessories" },
];

export function CategoriesView({
  products,
  loading,
  ar,
}: {
  products: CatalogProduct[];
  loading: boolean;
  ar: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const current = categories.find((c) => c.id === selected);
  const visible = selected ? products.filter((p) => p.category === selected) : products;

  return (
    <div className="space-y-5 pb-24 md:pb-6">
      <div className="grid grid-cols-3 gap-2.5 md:gap-4">
        {categories.map((category) => {
          const items = products.filter((p) => p.category === category.id);
          const active = selected === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelected(active ? null : category.id)}
              aria-pressed={active}
              className={`relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#111] text-white transition-transform active:scale-95 md:aspect-[16/10] ${
                active ? "ring-[3px] ring-[var(--primary)] ring-offset-2 ring-offset-[var(--background)]" : ""
              }`}
            >
              {items[0] ? (
                <Image src={items[0].image} alt="" fill sizes="33vw" className="object-cover" />
              ) : (
                <img
                  src={`/mobile/category_${category.icon}.svg`}
                  alt=""
                  className="absolute left-1/2 top-[38%] w-12 -translate-x-1/2 -translate-y-1/2 invert"
                />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-2 text-center md:p-4">
                <span className="block text-xs font-bold md:text-lg">{ar ? category.ar : category.fr}</span>
                <span className="block text-[10px] text-white/75 md:text-sm">
                  {loading ? "…" : `${items.length} ${ar ? "منتج" : items.length > 1 ? "produits" : "produit"}`}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <h2 className="!m-0 text-base font-bold md:text-xl">
          {current ? (ar ? current.ar : current.fr) : ar ? "جميع المنتجات" : "Tous les produits"}
        </h2>
        <Link
          href={selected ? `/boutique?category=${selected}` : "/boutique"}
          className="flex items-center gap-1 text-sm font-semibold !text-[var(--primary)]"
        >
          {ar ? "عرض الكل" : "Voir tout"}
          <ChevronRight size={15} className="rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>

      {visible.length ? (
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
          {visible.map((p) => (
            <StorefrontProductCard key={p.slug} product={p} />
          ))}
        </div>
      ) : (
        <p className="rounded-2xl bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
          {loading ? "…" : ar ? "لا توجد منتجات حالياً" : "Aucun produit dans cette catégorie pour le moment."}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5 md:gap-4">
        <Link
          href="/guide-des-tailles"
          className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-[var(--surface)] text-sm font-semibold"
        >
          <Ruler size={17} aria-hidden="true" />
          {ar ? "دليل المقاسات" : "Guide des tailles"}
        </Link>
        <Link
          href="/offres-flash"
          className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-sm font-semibold !text-white"
        >
          <Zap size={17} aria-hidden="true" />
          {ar ? "عروض فلاش" : "Offres Flash"}
        </Link>
      </div>
    </div>
  );
}
