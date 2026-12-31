"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  Grid2X2,
  Heart,
  House,
  Search,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import { useCart } from "./cart-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { useStoreProducts } from "@/lib/products/storefront";
import { getProductHref } from "@/lib/products/links";

const links = [
  ["/", "Accueil", "الرئيسية", House],
  ["/categories", "Catégories", "الفئات", Grid2X2],
  ["/favoris", "Favoris", "المفضلة", Heart],
  ["/panier", "Panier", "السلة", ShoppingCart],
  ["/mon-compte", "Profil", "حسابي", UserRound],
] as const;
function Menu() {
  const path = usePathname(),
    { cartCount } = useCart(),
    { lang } = useLanguage();
  return (
    <nav aria-label="Navigation">
      {links.map(([url, label, ar, Icon]) => (
        <Link
          key={url}
          href={url}
          aria-current={
            path === url ||
            (url === "/categories" && path === "/boutique") ||
            (url === "/mon-compte" && path.startsWith("/mon-compte/"))
              ? "page"
              : undefined
          }
        >
          <Icon size={22} />
          {lang === "ar" ? ar : label}
          {url === "/panier" && cartCount > 0 && <small>{cartCount}</small>}
        </Link>
      ))}
    </nav>
  );
}
export function Dock() {
  const path = usePathname();
  if (["/produit", "/checkout"].includes(path))
    return null;
  return (
    <div className="co-dock">
      <Menu />
    </div>
  );
}
function SearchPanel({ close }: { close: () => void }) {
  const [q, set] = useState("");
  const router = useRouter();
  const { products } = useStoreProducts();
  return (
    <div className="co-search">
      <form onSubmit={event => { event.preventDefault(); close(); router.push(`/boutique?search=${encodeURIComponent(q.trim())}`); }}>
        <Search />
        <input
          autoFocus
          placeholder="Rechercher un produit"
          aria-label="Recherche"
          name="search"
          value={q}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        />
        <button type="button" aria-label="Fermer" onClick={close}>
          <X />
        </button>
      </form>
      {q.trim() &&
        products
          .filter((p) =>
            (p.name + " " + p.brand).toLowerCase().includes(q.toLowerCase()),
          )
          .slice(0, 5)
          .map((p) => (
            <Link key={p.slug} href={getProductHref(p.slug)} onClick={close}>
              {p.name} · {p.price}
            </Link>
          ))}
    </div>
  );
}
function Bar({ desktop = false }) {
  const [open, set] = useState(false);
  return (
    <header className={"co-bar " + (desktop ? "co-wide" : "co-small")}>
      <div>
        <Link className="co-logo" href="/">
          <img src="/bloc212-mark.png" alt="" width={34} height={34} style={{ borderRadius: 8, marginInlineEnd: 5 }} />
          BLOC<span style={{ color: "#e30613" }}>212</span>
        </Link>
        {desktop && <Menu />}
        <button aria-label="Rechercher" onClick={() => set(!open)}>
          <Search size={21} />
        </button>
        <Link aria-label="Notifications" href="/notifications">
          <Bell size={21} />
        </Link>
        {open && <SearchPanel close={() => set(false)} />}
      </div>
    </header>
  );
}
type Props = { mobileMenuOpen?: boolean; onOpenMobileMenu: () => void };
export function DesktopTopBar(_props: Props) {
  return <Bar desktop />;
}
export function MobileTopBar(_props: Props) {
  return <Bar />;
}
