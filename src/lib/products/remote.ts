import type { CatalogProduct } from "@/components/catalog-data";
import { api } from "@/lib/api";
import { getCloudinaryOriginalUrl } from "@/lib/cloudinary";
import type { ProductDocument } from "@/lib/products/document";
import type { AdminProductRecord } from "@/lib/products/types";
import { formatMad, getCollectionLabel, getStockStatus } from "@/lib/products/utils";
import { SITE_URL } from "@/lib/site";

export function mapDocumentToAdminProduct(
  product: ProductDocument,
): AdminProductRecord {
  const stockBySize = product.stockBySize ?? {};
  const sizes = product.sizes?.length
    ? product.sizes
    : Object.keys(stockBySize).filter((size) => (stockBySize[size] ?? 0) > 0);
  const computedStock = Object.values(stockBySize).reduce((sum, quantity) => sum + quantity, 0);
  const stock = product.soldOut ? 0 : computedStock;
  const productImage = getCloudinaryOriginalUrl(product.image);
  const productGallery = (product.gallery?.length
    ? product.gallery
    : [{ src: product.image, alt: `${product.name} vue principale` }]
  ).map((galleryItem) => ({
    ...galleryItem,
    src: getCloudinaryOriginalUrl(galleryItem.src),
  }));

  return {
    id: product.slug,
    slug: product.slug,
    // Les fiches deja enregistrees portent encore l'ancien nom.
    brand: /^coin original$/i.test(product.brand) ? "BLOC 212" : product.brand,
    category: product.category,
    gender: product.gender,
    name: product.name,
    priceValue: product.priceValue,
    priceLabel: formatMad(product.priceValue),
    compareAtPriceValue: product.compareAtPriceValue,
    compareAtPriceLabel: product.compareAtPriceValue ? formatMad(product.compareAtPriceValue) : undefined,
    description: product.description,
    badge: product.badge,
    image: productImage,
    gallery: productGallery,
    sizes,
    stockBySize,
    stock,
    stockStatus: getStockStatus(stock),
    collectionLabel: getCollectionLabel(product),
    soldOut: product.soldOut,
    hidden: product.hidden ?? false,
    authenticityLabel: product.authenticityLabel,
    deliveryLabel: product.deliveryLabel,
    deliveryRegion: product.deliveryRegion,
  };
}

export function mapAdminProductToCatalogProduct(product: AdminProductRecord): CatalogProduct {
  return {
    slug: product.slug,
    brand: product.brand,
    category: product.category,
    gender: product.gender,
    name: product.name,
    price: product.priceLabel.replace("MAD", "DH").trim(),
    compareAtPrice: product.compareAtPriceLabel?.replace("MAD", "DH").trim(),
    description: product.description,
    badge: product.badge,
    image: product.image,
    gallery: product.gallery,
    sizes: product.sizes,
    soldOut: product.soldOut,
    hidden: product.hidden ?? false,
    authenticityLabel: product.authenticityLabel,
    deliveryLabel: product.deliveryLabel,
    deliveryRegion: product.deliveryRegion,
  };
}

/** Pendant le build, il n'y a pas de Worker local : on interroge le site en ligne. */
async function fetchDocuments(view: "summary" | "admin-summary") {
  if (typeof window !== "undefined") {
    return (await api<{ products: ProductDocument[] }>(`products?view=${view}`)).products;
  }
  const response = await fetch(`${process.env.PRODUCTS_API_URL ?? SITE_URL}/api/products?view=${view}`);
  if (!response.ok) return [];
  return ((await response.json()) as { products: ProductDocument[] }).products;
}

export async function fetchAdminProducts(): Promise<AdminProductRecord[]> {
  return (await fetchDocuments("admin-summary")).map(mapDocumentToAdminProduct);
}

export async function fetchAdminProductBySlug(slug: string) {
  try {
    const { product } = await api<{ product: ProductDocument }>(`products/${encodeURIComponent(slug)}`);
    return mapDocumentToAdminProduct(product);
  } catch {
    return null;
  }
}

export async function fetchCatalogProducts() {
  try {
    return (await fetchDocuments("summary")).map(mapDocumentToAdminProduct).map(mapAdminProductToCatalogProduct);
  } catch (error) {
    if (typeof window !== "undefined") throw error;
    return [];
  }
}

export async function fetchCatalogProductBySlug(slug: string) {
  const result = await fetch(`/api/products/${encodeURIComponent(slug)}`, { credentials: "same-origin" });
  if (result.status === 404) return null;
  if (!result.ok) throw new Error("Impossible de charger le produit.");
  const {product} = await result.json() as {product: ProductDocument};
  if (!product || product.hidden) return null;
  const mapped = mapAdminProductToCatalogProduct(mapDocumentToAdminProduct(product));
  // Store only a versioned URL in carts and recently viewed items, not a base64 photo.
  if (mapped.image.startsWith("data:")) mapped.image = `/api/products/${encodeURIComponent(slug)}/image?v=${product.updatedAt}`;
  return mapped;
}
