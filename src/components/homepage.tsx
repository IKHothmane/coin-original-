"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, Zap } from "lucide-react";
import {
  DesktopTopBar,
  MobileTopBar,
  StorefrontProductCard,
} from "./homepage-sections";
import { CategoriesView } from "./categories-view";
import { useStoreProducts } from "@/lib/products/storefront";
import { readRecentlyViewed } from "@/lib/products/recently-viewed";
import { useLanguage } from "@/lib/i18n/language-context";

export function Frame({
  title,
  back = "/",
  children,
}: {
  title?: string;
  back?: string;
  children: ReactNode;
}) {
  return (
    <>
      <DesktopTopBar onOpenMobileMenu={() => {}} />
      <MobileTopBar onOpenMobileMenu={() => {}} />
      <main className="co-frame">
        {title && (
          <h1>
            <Link aria-label="Retour" href={back}>
              <ArrowLeft />
            </Link>
            {title}
          </h1>
        )}
        {children}
      </main>
    </>
  );
}
const categories = [
  ["Chaussures", "shoes", "أحذية"],
  ["Vetements", "clothes", "ملابس"],
  ["Accessoires", "accessories", "إكسسوارات"],
];
export function Homepage({
  view = "home",
}: {
  view?: "home" | "categories" | "offers";
}) {
  const { products, loading } = useStoreProducts(),
    { lang } = useLanguage();
  const ar = lang === "ar",
    home = view === "home",
    flash = view === "offers";
  const [recent] = useState(() => readRecentlyViewed().map((p) => p.slug));
  const offers = products.filter(
    (p) =>
      p.compareAtPrice &&
      Number(p.compareAtPrice.replace(/\D/g, "")) >
        Number(p.price.replace(/\D/g, "")),
  );
  const viewed = recent.flatMap((slug) =>
    products.filter((p) => p.slug === slug),
  );
  const grid = (list: typeof products) =>
    list.length ? (
      <div className="co-grid">
        {list.map((p) => (
          <StorefrontProductCard key={p.slug} product={p} />
        ))}
      </div>
    ) : (
      <p className="co-empty">
        {loading
          ? "…"
          : ar
            ? "لا توجد منتجات حالياً"
            : "Aucun produit disponible pour le moment"}
      </p>
    );
  const section = (title: string, href: string) => (
    <h2>
      {title}
      <Link href={href}>
        {ar ? "عرض الكل" : "Voir tout"} <ChevronRight size={15} />
      </Link>
    </h2>
  );
  const cats = ar ? "الفئات" : "Catégories",
    promo = ar ? "عروض فلاش" : "Offres Flash";
  if (view === "categories")
    return (
      <Frame title={ar ? cats : "Catégories"}>
        <CategoriesView products={products} loading={loading} ar={ar} />
      </Frame>
    );
  return (
    <Frame
      title={home ? undefined : promo}
    >
      {home && (
        <>
          <Link className="co-banner" href="/boutique?category=Chaussures">
            <img className="co-hero" src="/bloc212-banner.jpg" alt="BLOC 212, streetwear et lifestyle" />
          </Link>
          {section(cats, "/categories")}
        </>
      )}
      {!flash && (
        <div className="co-cats">
          {categories.map(([name, icon, label]) => (
            <Link key={name} href={"/boutique?category=" + name}>
              <img alt="" src={"/mobile/category_" + icon + ".svg"} />
              {ar ? label : name === "Vetements" ? "Vêtements" : name}
            </Link>
          ))}
        </div>
      )}
      {!flash && (
        <>
          {section(
            home
              ? ar
                ? "أحدث المنتجات"
                : "Nouveautés"
              : ar
                ? "جميع المنتجات"
                : "Tous les produits",
            "/boutique",
          )}
          {grid(home ? products.slice(0, 4) : products)}
        </>
      )}
      {flash && grid(offers)}
      {home && (
        <section className="co-offers">
          <h2>
            <Zap size={18} />
            {promo}
            <Link href="/offres-flash">{ar ? "عرض الكل" : "Voir tout"}</Link>
          </h2>
          {offers.length ? (
            grid(offers.slice(0, 4))
          ) : (
            <p className="co-empty">
              {loading
                ? "…"
                : ar
                  ? "لا توجد عروض حالياً"
                  : "Aucune offre flash en cours"}
            </p>
          )}
        </section>
      )}
      {home && viewed.length > 0 && (
        <>
          <h2>{ar ? "شوهد مؤخراً" : "Produits récemment consultés"}</h2>
          {grid(viewed.slice(0, 4))}
        </>
      )}
    </Frame>
  );
}
