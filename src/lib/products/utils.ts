import type { ProductBadgeTone, StockStatus } from "./types";

export const CATEGORY_DETAILS = [
  { id: "Homme", ar: "رجال", image: "/categories/homme.jpeg" },
  { id: "Femme", ar: "نساء", image: "/categories/femme.jpeg" },
  { id: "Sweatshirts & Hoodies", ar: "سويت شيرت وهوديز", image: "/categories/sweats.jpeg" },
  { id: "T-shirts & Polos", ar: "تيشيرتات وبولو", image: "/categories/tshirts.jpeg" },
  { id: "Jeans & Pantalons", ar: "جينز وسراويل", image: "/categories/jeans.jpeg" },
  { id: "Vestes & Manteaux", ar: "سترات ومعاطف", image: "/categories/vestes.jpeg" },
  { id: "Chaussures", ar: "أحذية", image: "/categories/chaussures.jpeg" },
  { id: "Accessoires", ar: "إكسسوارات", image: "/categories/accessoires.jpeg" },
] as const;
export const PRODUCT_CATEGORIES: readonly string[] = CATEGORY_DETAILS.map(({ id }) => id);
export const DEPARTMENTS = CATEGORY_DETAILS.slice(0, 2);
export const SUBCATEGORIES = CATEGORY_DETAILS.slice(2);
export const DEFAULT_PRODUCT_CATEGORY = "Vetements";

export function isDepartment(value: unknown): value is "Homme" | "Femme" {
  return value === "Homme" || value === "Femme";
}

export function departmentOf(product: { gender?: string; category: string }) {
  if (isDepartment(product.gender)) return product.gender;
  return isDepartment(product.category) ? product.category : undefined;
}

export function categoryLink(department: string, category?: string | null) {
  const params = new URLSearchParams({ category: department });
  if (category) params.set("subcategory", category);
  return "/boutique?" + params.toString();
}

export const PRODUCT_STATUSES = ["Aucun", "Nouveaute", "Solde", "Rupture"] as const;

export const SHOE_SIZE_LABELS = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"];
export const CLOTHING_SIZE_LABELS = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
export const ACCESSORY_SIZE_LABELS = ["Unique"];

export function formatMad(value: number) {
  return `${new Intl.NumberFormat("fr-FR").format(value)} MAD`;
}

export function slugifyProductName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getCollectionLabel(product: { category: string }) {
  if (product.category === "Chaussures") {
    return "Collection Summer 24";
  }

  if (product.category === "Vetements" || product.category === "Hoodies") {
    return "Essentials Series";
  }

  return "Lifestyle Pack";
}

export function getStockStatus(stock: number): StockStatus {
  if (stock <= 0) {
    return "Hors stock";
  }

  if (stock <= 8) {
    return "Stock faible";
  }

  return "Actif";
}

export function getSizeLabelsByCategory(category: string) {
  if (category === "Chaussures") {
    return SHOE_SIZE_LABELS;
  }

  if (category === "Accessoires") {
    return ACCESSORY_SIZE_LABELS;
  }

  return CLOTHING_SIZE_LABELS;
}

/**
 * Toutes les tailles de la catégorie, pour montrer aussi celles qui manquent.
 * Un produit aux tailles hors barème (ou un accessoire) n'affiche que les siennes.
 */
export function getDisplaySizes(category: string, available: string[]) {
  const standard = category === "Accessoires" ? [] : getSizeLabelsByCategory(category);
  if (!available.some((size) => standard.includes(size))) return available;
  return [...standard, ...available.filter((size) => !standard.includes(size))];
}

export function getBadgeConfig(
  status: string,
): { label: string; tone: ProductBadgeTone; soldOut?: boolean } | undefined {
  if (status === "Nouveaute") {
    return { label: "Nouveaute", tone: "primary" };
  }

  if (status === "Solde") {
    return { label: "Solde", tone: "tertiary" };
  }

  if (status === "Rupture") {
    return { label: "Rupture", tone: "error", soldOut: true };
  }

  return undefined;
}

export function getStatusFromProduct(product: {
  soldOut: boolean;
  badge?: { tone: ProductBadgeTone } | null;
}) {
  if (product.soldOut || product.badge?.tone === "error") {
    return "Rupture";
  }

  if (product.badge?.tone === "tertiary") {
    return "Solde";
  }

  if (product.badge?.tone === "primary") {
    return "Nouveaute";
  }

  return "Aucun";
}

export function normalizeCategory(category: string) {
  if (PRODUCT_CATEGORIES.includes(category)) {
    return category;
  }

  return "Vetements";
}

export function createInitialSizeStock(category: string) {
  return getSizeLabelsByCategory(category).reduce<Record<string, number>>((accumulator, size) => {
    accumulator[size] = 0;
    return accumulator;
  }, {});
}
