"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import {
  BottomDock,
  DesktopTopBar,
  MobileDrawer,
  MobileTopBar,
  StorefrontProductCard,
} from "@/components/homepage-sections";
import {
  PRODUCTS_PER_PAGE,
  sortOptions,
  type BoutiqueProduct,
  type BoutiqueSortValue,
} from "@/components/boutique-page-data";
import { useStoreProducts } from "@/lib/products/storefront";
import { useTranslation } from "@/lib/i18n/use-translation";

function parsePrice(price: string) {
  return Number(price.replace(/[^\d]/g, ""));
}

function sortProducts(products: BoutiqueProduct[], sortBy: BoutiqueSortValue) {
  const sortedProducts = [...products];

  if (sortBy === "price-asc") {
    sortedProducts.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
  }

  if (sortBy === "price-desc") {
    sortedProducts.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
  }

  return sortedProducts;
}

import { CATEGORY_DETAILS as categoryFilters, DEPARTMENTS, SUBCATEGORIES, isDepartment, departmentOf, categoryLink } from "@/lib/products/utils";

function CategoryChips({ activeCategory, sub, hasBadge }: { sub: string | null; activeCategory: string | null; hasBadge: boolean }) {
  const { t, lang } = useTranslation();
  const chips = [
    {
      href: "/boutique",
      label: t("sections.voir_tout"),
      active: !activeCategory && !hasBadge,
    },
    ...DEPARTMENTS.map((category) => ({
      href: `/boutique?category=${encodeURIComponent(category.id)}`,
      label: lang === "ar" ? category.ar : category.id,
      active: activeCategory?.toLowerCase() === category.id.toLowerCase(),
    })),
    ...SUBCATEGORIES.map(item => ({
      href: isDepartment(activeCategory) ? categoryLink(activeCategory, item.id) : categoryLink(item.id),
      label: lang === "ar" ? item.ar : item.id,
      active: (sub ?? activeCategory) === item.id,
    })),
  ];

  return (
    <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
      {chips.map((chip) => (
        <Link
          key={chip.href}
          href={chip.href}
          aria-current={chip.active ? "page" : undefined}
          className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            chip.active
              ? "bg-[var(--primary)] !text-white"
              : "bg-[var(--surface)] text-[var(--muted)] shadow-[var(--card-shadow)] hover:text-[var(--primary)]"
          }`}
        >
          {chip.label}
        </Link>
      ))}
    </div>
  );
}

function BoutiqueHeader({
  title,
  searchQuery,
  onSearchChange,
}: {
  title: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <h1 className="font-[var(--font-display)] text-2xl font-black text-[var(--foreground)] md:text-3xl">
        {title}
      </h1>
      <label className="flex h-11 items-center gap-2 rounded-full bg-[var(--surface)] px-4 shadow-[var(--card-shadow)] md:w-80">
        <Search size={17} className="shrink-0 text-[var(--muted)]" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={t("boutique.search")}
          aria-label={t("boutique.search")}
          className="w-full min-w-0 bg-transparent text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)]"
        />
      </label>
    </div>
  );
}

function BoutiqueToolbar({
  totalCount,
  sortBy,
  onSortChange,
}: {
  totalCount: number | null;
  sortBy: BoutiqueSortValue;
  onSortChange: (value: BoutiqueSortValue) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <p className="text-sm text-[var(--muted)]">
        {totalCount === null ? "" : `${totalCount} ${t("boutique.produits")}`}
      </p>
      <select
        value={sortBy}
        onChange={(event) => onSortChange(event.target.value as BoutiqueSortValue)}
        aria-label={t("boutique.trier_par")}
        className="cursor-pointer rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--foreground)] shadow-[var(--card-shadow)] outline-none"
      >
        {sortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {t(`boutique.${option.value}`)}
          </option>
        ))}
      </select>
    </div>
  );
}

function EmptyResults({ searchQuery, onReset }: { searchQuery: string; onReset: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="surface-panel px-6 py-14 text-center">
      <p className="section-title text-[var(--foreground)]">
        {t("boutique.aucun_produit")}
      </p>
      <p className="mx-auto mt-3 max-w-md text-sm text-[var(--muted)]">
        {searchQuery ? "Aucun résultat pour « "+searchQuery+" ». Essayez un autre mot-clé." : "Aucun article disponible dans cette sélection."}
      </p>
      <Link href="/boutique" onClick={onReset} className="btn btn--primary mt-6 !text-white">
        {t("sections.voir_tout")}
      </Link>
    </div>
  );
}

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav
      className="mt-10 flex items-center justify-center gap-2 md:mt-12"
      aria-label="Pagination"
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-soft)] bg-[var(--surface)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Page precedente"
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      {pages.map((page) => (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          className={`h-10 w-10 rounded-lg border text-sm font-bold transition-colors ${
            currentPage === page
              ? "border-[var(--primary)] bg-[var(--primary)] text-white"
              : "border-[var(--border-soft)] bg-[var(--surface)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
          }`}
        >
          {page}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-soft)] bg-[var(--surface)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Page suivante"
      >
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </nav>
  );
}

export function BoutiquePage({ initialProducts }: { initialProducts?: BoutiqueProduct[] }) {
  const { t, lang } = useTranslation();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");
  const sub = isDepartment(categoryParam) ? searchParams.get("subcategory") : null;
  const badgeParam = searchParams.get("badge");
  const searchParam = searchParams.get("search") ?? "";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const catalog = useStoreProducts();
  const products = initialProducts ?? catalog.products;
  const loading = initialProducts === undefined && catalog.loading;
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<BoutiqueSortValue>("latest");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    setSearchQuery(searchParam);
    setCurrentPage(1);
  }, [searchParam, categoryParam, sub, badgeParam]);

  const filteredProducts = useMemo(() => {
    let result = products;

    // Filter by category from URL param
    if (categoryParam) {
      result = result.filter((product) =>
        isDepartment(categoryParam)
          ? departmentOf(product) === categoryParam && (!sub || product.category === sub)
          : product.category?.toLowerCase() === categoryParam.toLowerCase(),
      );
    }

    // Filter by badge from URL param
    if (badgeParam) {
      result = result.filter((product) =>
        product.badge?.label?.toLowerCase() === badgeParam.toLowerCase(),
      );
    }

    // Filter out hidden products
    result = result.filter((product) => !product.hidden);

    // Filter by search query
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (normalizedQuery) {
      result = result.filter((product) =>
        [product.category, product.brand, product.name, product.price, product.sizes.join(" ")]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery),
      );
    }

    return result;
  }, [products, searchQuery, categoryParam, sub, badgeParam]);

  const sortedProducts = useMemo(
    () => sortProducts(filteredProducts, sortBy),
    [filteredProducts, sortBy],
  );

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / PRODUCTS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * PRODUCTS_PER_PAGE;
  const visibleProducts = sortedProducts.slice(startIndex, startIndex + PRODUCTS_PER_PAGE);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleSortChange = (value: BoutiqueSortValue) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    const nextPage = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeFilter = categoryFilters.find((c) => c.id.toLowerCase() === categoryParam?.toLowerCase());
  const title = activeFilter ? (lang === "ar" ? activeFilter.ar : activeFilter.id) : (categoryParam ?? badgeParam ?? t("boutique.title"));

  return (
    <div className="brand-shell min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <DesktopTopBar
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />
      <div className="md:hidden">
        <MobileTopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
      </div>
      <MobileDrawer
        mobileMenuOpen={mobileMenuOpen}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />
      <BottomDock
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <main className="page-with-header" dir={lang === "ar" ? "rtl" : "ltr"}>
        <section className="container-site py-4 pb-28 md:py-8">
          <BoutiqueHeader title={title} searchQuery={searchQuery} onSearchChange={handleSearchChange} />

          <CategoryChips sub={sub} activeCategory={categoryParam} hasBadge={Boolean(badgeParam)} />

          <BoutiqueToolbar
            totalCount={loading ? null : sortedProducts.length}
            sortBy={sortBy}
            onSortChange={handleSortChange}
          />

          {loading ? (
            <div className="py-20 text-center">
              <p className="text-sm text-[var(--muted)]">{t("boutique.chargement")}</p>
            </div>
          ) : visibleProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
              {visibleProducts.map((product) => (
                <StorefrontProductCard key={product.slug} product={product} />
              ))}
            </div>
          ) : (
            <EmptyResults searchQuery={searchQuery} onReset={() => handleSearchChange("")} />
          )}

          <Pagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </section>
      </main>
    </div>
  );
}
