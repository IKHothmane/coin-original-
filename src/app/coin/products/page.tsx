"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ExternalLink, Eye, Package, Pencil, Plus, Search, Trash2, XCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { AdminProductRecord } from "@/lib/products/types";
import { getProductRepository } from "@/lib/products/repository";
import { getProductHref } from "@/lib/products/links";

type Filter = "all" | "online" | "hidden" | "low" | "out";

const filters: { id: Filter; label: string; match: (p: AdminProductRecord) => boolean }[] = [
  { id: "all", label: "Tous", match: () => true },
  { id: "online", label: "En ligne", match: (p) => !p.hidden },
  { id: "hidden", label: "Masqués", match: (p) => p.hidden },
  { id: "low", label: "Stock faible", match: (p) => p.stockStatus === "Stock faible" },
  { id: "out", label: "Rupture", match: (p) => p.stockStatus === "Hors stock" },
];

const card = "border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--card-shadow)]";
const iconButton =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-soft)] text-[var(--foreground)] transition-colors";

function StockBadge({ product }: { product: AdminProductRecord }) {
  const tone =
    product.stockStatus === "Hors stock"
      ? "bg-red-500/10 text-red-600"
      : product.stockStatus === "Stock faible"
        ? "bg-amber-500/15 text-amber-700"
        : "bg-emerald-500/10 text-emerald-600";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {product.stock} en stock
    </span>
  );
}

export default function AdminProductsPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [products, setProducts] = useState<AdminProductRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isMounted = true;

    getProductRepository()
      .fetchAll()
      .then((result) => {
        if (isMounted) setProducts(result);
      })
      .catch((error) => {
        if (isMounted) setLoadError(error instanceof Error ? error.message : "Connexion D1 impossible.");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    const match = filters.find((item) => item.id === filter)!.match;
    return products.filter(
      (p) => match(p) && (!text || [p.name, p.slug, p.gender ?? "", p.category, p.brand].some((v) => v.toLowerCase().includes(text))),
    );
  }, [products, query, filter]);

  const count = (id: Filter) => products.filter(filters.find((item) => item.id === id)!.match).length;

  const remove = async (product: AdminProductRecord) => {
    if (!window.confirm(`Supprimer "${product.name}" ? Cette action est irreversible.`)) return;
    const result = await getProductRepository().delete(product.slug);
    if (result.error) alert(result.error);
    else setProducts((current) => current.filter((item) => item.slug !== product.slug));
  };

  const stats = [
    { label: "Produits", value: count("all"), icon: Package, tone: "bg-[var(--primary-soft)] text-[var(--primary)]" },
    { label: "En ligne", value: count("online"), icon: Eye, tone: "bg-emerald-500/10 text-emerald-600" },
    { label: "Stock faible", value: count("low"), icon: AlertTriangle, tone: "bg-amber-500/15 text-amber-700" },
    { label: "Rupture", value: count("out"), icon: XCircle, tone: "bg-red-500/10 text-red-600" },
  ];

  return (
    <div className="space-y-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--foreground)] md:text-2xl">Mes produits</h1>
          <p className="text-sm text-[var(--muted)]">Stock, visibilité et contenu du catalogue</p>
        </div>
        <Link
          href="/coin/products/new"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold !text-white transition-colors hover:bg-[var(--primary-strong)]"
        >
          <Plus size={18} aria-hidden="true" />
          Ajouter
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <article key={label} className={`${card} flex items-center gap-3 p-3`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xl font-bold leading-tight">{isLoading || loadError ? "–" : value}</p>
              <p className="text-xs text-[var(--muted)]">{label}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="relative">
        <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un produit"
          aria-label="Rechercher un produit"
          className={`${card} h-12 w-full pl-11 pr-3 text-base text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]`}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrer les produits">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
            className={`h-10 shrink-0 border px-4 text-sm font-medium transition-colors ${
              filter === item.id
                ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                : "border-[var(--border-soft)] bg-[var(--surface)] text-[var(--foreground)]"
            }`}
          >
            {item.label}
            {isLoading || loadError ? "" : ` (${count(item.id)})`}
          </button>
        ))}
      </div>

      {loadError ? (
        <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-600">{loadError}</p>
      ) : null}

      {isLoading ? (
        <p className={`${card} rounded-2xl p-8 text-center text-sm text-[var(--muted)]`}>Chargement des produits…</p>
      ) : null}

      {!isLoading && !loadError && visible.length === 0 ? (
        <p className={`${card} rounded-2xl p-8 text-center text-sm text-[var(--muted)]`}>
          {products.length ? "Aucun produit ne correspond." : "Aucun produit pour le moment."}
        </p>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((product) => (
          <article key={product.slug} className={`${card} flex flex-col gap-3 p-3`}>
            <div className="flex gap-3">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-soft)]">
                <Image src={product.image} alt={product.name} fill sizes="96px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[var(--muted)]">
                  {product.gender && product.gender + " · "}{product.category}
                  {product.hidden ? " · Masqué" : ""}
                </p>
                <h2 className="line-clamp-2 text-base font-semibold leading-snug text-[var(--foreground)]">
                  {product.name}
                </h2>
                <p className="mt-1 text-lg font-bold text-[var(--price)]">{product.priceLabel}</p>
                <div className="mt-1">
                  <StockBadge product={product} />
                </div>
              </div>
            </div>

            <div className="mt-auto flex gap-2 border-t border-[var(--border-soft)] pt-3">
              <Link
                href={`/coin/products/edit?slug=${product.slug}`}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--surface-soft)] text-sm font-semibold text-[var(--foreground)] transition-colors hover:text-[var(--primary)]"
              >
                <Pencil size={16} aria-hidden="true" />
                Modifier
              </Link>
              {product.hidden ? null : (
                <Link
                  href={getProductHref(product.slug)}
                  className={`${iconButton} hover:border-[var(--primary)] hover:text-[var(--primary)]`}
                  aria-label={`Voir ${product.name} sur le site`}
                >
                  <ExternalLink size={17} />
                </Link>
              )}
              <button
                type="button"
                onClick={() => void remove(product)}
                className={`${iconButton} hover:border-red-500 hover:text-red-600`}
                aria-label={`Supprimer ${product.name}`}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </article>
        ))}
      </div>

      {!isLoading && !loadError && products.length ? (
        <p className="text-center text-xs text-[var(--muted)]">
          {visible.length} sur {products.length} produits
        </p>
      ) : null}
    </div>
  );
}
