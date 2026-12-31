"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Ruler, Zap } from "lucide-react";
import { StorefrontProductCard } from "@/components/homepage-sections";
import type { CatalogProduct } from "@/components/catalog-data";

import { CATEGORY_DETAILS, categoryLink, departmentOf, isDepartment } from "@/lib/products/utils";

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
  const [sub, setSub] = useState<string | null>(null);
  const current = CATEGORY_DETAILS.find(c => c.id === (sub ?? selected));
  const group = selected ? products.filter(p => departmentOf(p) === selected) : products;
  const visible = sub ? group.filter(p => p.category === sub) : group;

  return (
    <div className="space-y-5 pb-24 md:pb-6">
      <div className="grid grid-cols-4 gap-2 lg:grid-cols-8 md:gap-4">
          {CATEGORY_DETAILS.map((category) => {
            const department = isDepartment(category.id);
            const items = department ? products.filter(p => departmentOf(p) === category.id) : group.filter(p => p.category === category.id);
            const active = (department ? selected : sub) === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  if (department) {
                    setSelected(active ? null : category.id);
                    setSub(null);
                  } else setSub(active ? null : category.id);
                }}
                aria-pressed={active}
                className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl transition-transform active:scale-95 ${
                  active ? "ring-[3px] ring-[var(--primary)] ring-offset-2 ring-offset-[var(--background)]" : ""
                }`}
              >
                <Image src={category.image} alt="" width={104} height={104} className="aspect-square w-[72px] rounded-xl object-cover md:w-[104px]" />
                <span className="text-center">
                  <span className="block text-[11px] font-bold leading-tight md:text-sm">{ar ? category.ar : category.id}</span>
                  <span className="block text-[10px] text-[var(--muted)] md:text-xs">
                    {loading ? "…" : `${items.length} ${ar ? "منتج" : items.length > 1 ? "produits" : "produit"}`}
                  </span>
                </span>
              </button>
            );
          })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <h2 className="!m-0 text-base font-bold md:text-xl">
          {current ? (ar ? current.ar : current.id) : ar ? "جميع المنتجات" : "Tous les produits"}
        </h2>
        <Link
          href={selected ? categoryLink(selected, sub) : sub ? categoryLink(sub) : "/boutique"}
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
