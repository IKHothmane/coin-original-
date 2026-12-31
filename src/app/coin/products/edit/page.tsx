"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AdminEditProductPage } from "@/components/admin-edit-product-page";
import type { AdminProductRecord } from "@/lib/products/types";
import { getProductRepository } from "@/lib/products/repository";

function AdminEditProductLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] px-6 text-center text-[var(--foreground)]">
      <p className="font-mono text-xs uppercase tracking-widest text-[var(--foreground)]">
        Chargement du produit...
      </p>
    </div>
  );
}

function AdminEditProductContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");
  const [product, setProduct] = useState<AdminProductRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadProduct = async () => {
      if (!slug) {
        setProduct(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const nextProduct = await getProductRepository().fetchBySlug(slug);

      if (isMounted) {
        setProduct(nextProduct);
        setIsLoading(false);
      }
    };

    void loadProduct();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (isLoading) {
    return <AdminEditProductLoading />;
  }

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--surface)] px-6 text-center text-[var(--foreground)]">
        <p className="font-[var(--font-display)] text-4xl uppercase">Produit introuvable</p>
        <Link
          href="/coin/products"
          className="border border-[#f5838a] px-5 py-3 font-mono text-xs uppercase text-[var(--primary-strong)]"
        >
          Retour a la liste
        </Link>
      </div>
    );
  }

  return <AdminEditProductPage key={product.slug} product={product} />;
}

export default function AdminEditProductStaticPage() {
  return (
    <>
      <div className="min-h-screen pb-24 pt-6">
        <Suspense fallback={<AdminEditProductLoading />}>
          <AdminEditProductContent />
        </Suspense>
      </div>
    </>
  );
}
