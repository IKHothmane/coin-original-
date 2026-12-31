import type { ProductBadgeTone, ProductGalleryItem, ProductMutationInput } from "./types";
import { slugifyProductName } from "./utils";

/** Forme d'un produit tel qu'il est stocke dans la base. */
export type ProductDocument = {
  slug: string;
  brand: string;
  category: string;
  gender?: "Homme" | "Femme";
  name: string;
  priceValue: number;
  compareAtPriceValue?: number;
  description: string;
  image: string;
  gallery: ProductGalleryItem[];
  sizes: string[];
  stockBySize: Record<string, number>;
  soldOut: boolean;
  hidden: boolean;
  badge?: {
    label: string;
    tone: ProductBadgeTone;
  };
  authenticityLabel?: string;
  deliveryLabel?: string;
  deliveryRegion?: string;
  createdAt: number;
  updatedAt: number;
};

export function buildProductDocument(input: ProductMutationInput, existingCreatedAt?: number): ProductDocument {
  // Ne garder que les tailles avec un stock positif
  const stockBySize = Object.entries(input.stockBySize)
    .filter(([, quantity]) => quantity > 0)
    .reduce<Record<string, number>>((accumulator, [size, quantity]) => {
      accumulator[size] = quantity;
      return accumulator;
    }, {});
  const sizes = Object.keys(stockBySize);
  const totalStock = Object.values(stockBySize).reduce((sum, quantity) => sum + quantity, 0);
  const now = Date.now();

  return {
    slug: input.slug ?? slugifyProductName(input.name),
    brand: input.brand,
    category: input.category,
    ...(input.gender ? { gender: input.gender } : {}),
    name: input.name,
    priceValue: input.priceValue,
    description: input.description ?? "",
    image: input.image,
    gallery: input.gallery,
    sizes,
    stockBySize,
    soldOut: input.soldOut ?? totalStock <= 0,
    hidden: input.hidden ?? false,
    createdAt: existingCreatedAt ?? now,
    updatedAt: now,
    ...(input.compareAtPriceValue !== undefined && input.compareAtPriceValue > 0
      ? { compareAtPriceValue: input.compareAtPriceValue }
      : {}),
    ...(input.badge ? { badge: input.badge } : {}),
    ...(input.authenticityLabel ? { authenticityLabel: input.authenticityLabel } : {}),
    ...(input.deliveryLabel ? { deliveryLabel: input.deliveryLabel } : {}),
    ...(input.deliveryRegion ? { deliveryRegion: input.deliveryRegion } : {}),
  };
}
