import type { ProductBadgeTone, ProductGalleryItem } from "@/lib/products/types";

export type { ProductBadgeTone, ProductGalleryItem };

export type CatalogProduct = {
  slug: string;
  brand: string;
  category: string;
  gender?: "Homme" | "Femme";
  name: string;
  price: string;
  compareAtPrice?: string;
  description: string;
  badge?: {
    label: string;
    tone: ProductBadgeTone;
  };
  image: string;
  gallery: ProductGalleryItem[];
  sizes: string[];
  soldOut?: boolean;
  hidden?: boolean;
  authenticityLabel?: string;
  deliveryLabel?: string;
  deliveryRegion?: string;
};
