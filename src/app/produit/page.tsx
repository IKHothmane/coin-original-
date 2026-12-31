import { Suspense } from "react";
import { ProduitQueryPage } from "@/components/produit-query-page";

export default function ProduitPage() {
  return (
    <Suspense fallback={<div className="min-h-[100svh] bg-[var(--background)]" aria-busy="true" />}>
      <ProduitQueryPage />
    </Suspense>
  );
}
