"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Zap } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import type { CatalogProduct } from "@/components/catalog-data";
import { createOrder } from "@/lib/orders/store";

const inputClass =
  "w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-base text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]";

/** Commande directe d'un produit, sans passer par le panier (mobile). */
export function QuickOrderForm({
  product,
  size,
  quantity,
  onMissingSize,
}: {
  product: CatalogProduct;
  size: string;
  quantity: number;
  onMissingSize: () => void;
}) {
  const router = useRouter();
  const { user: session } = useAuth();
  const user = session?.role === "customer" ? session : null;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (product.sizes.length > 1 && !size) {
      onMissingSize();
      setError("Veuillez sélectionner une taille.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const price = Number(product.price.replace(/[^0-9]/g, ""));

    setError(null);
    setIsSubmitting(true);
    const result = await createOrder({
      // Adresse et ville sont saisies ensemble, enregistrees dans "city".
      customer: { fullName: field("fullName"), phone: field("phone"), city: field("location"), address: "" },
      items: [
        {
          id: `${product.slug}-${size}`,
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          size,
          price,
          quantity,
          image: product.image,
        },
      ],
      total: price * quantity,
    });

    if (result.data) {
      router.push(`/merci?ref=${result.data.id}&status=confirmation`);
      return;
    }
    setIsSubmitting(false);
    setError(result.error || "Une erreur inconnue est survenue.");
  };

  return (
    <form className="space-y-2.5 border-t border-[var(--border-soft)] pt-4 lg:hidden" onSubmit={handleSubmit}>
      <input
        key={user?.displayName}
        name="fullName"
        required
        maxLength={120}
        autoComplete="name"
        defaultValue={user?.displayName ?? ""}
        placeholder="Nom et prénom"
        aria-label="Nom et prénom"
        className={inputClass}
      />
      <input
        key={user?.phoneNumber}
        name="phone"
        type="tel"
        required
        maxLength={30}
        autoComplete="tel"
        defaultValue={user?.phoneNumber ?? ""}
        placeholder="Téléphone"
        aria-label="Téléphone"
        className={inputClass}
      />
      <input
        name="location"
        required
        maxLength={100}
        autoComplete="street-address"
        placeholder="Adresse et ville"
        aria-label="Adresse et ville"
        className={inputClass}
      />
      {error ? <p role="alert" className="text-sm text-red-500">{error}</p> : null}
      <button type="submit" disabled={isSubmitting} className="btn btn--primary w-full !min-h-12 disabled:opacity-60">
        <Zap size={16} aria-hidden="true" />
        {isSubmitting ? "Traitement..." : "Commander - paiement à la livraison"}
      </button>
    </form>
  );
}
