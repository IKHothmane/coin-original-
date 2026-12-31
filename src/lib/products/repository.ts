import type { CatalogProduct } from "@/components/catalog-data";
import { api, errorMessage } from "@/lib/api";
import { invalidateStoreCatalog } from "./storefront";
import type { ProductDocument } from "./document";
import {
  fetchAdminProductBySlug,
  fetchAdminProducts,
  fetchCatalogProductBySlug,
  fetchCatalogProducts,
  mapDocumentToAdminProduct,
} from "./remote";
import type { AdminProductRecord, ProductMutationInput } from "./types";

type MutationResult = Promise<{ data: AdminProductRecord | null; error: string | null }>;

export type ProductRepository = {
  isConfigured: () => boolean;
  fetchAll: () => Promise<AdminProductRecord[]>;
  fetchBySlug: (slug: string) => Promise<AdminProductRecord | null>;
  create: (input: ProductMutationInput) => MutationResult;
  update: (slug: string, input: ProductMutationInput) => MutationResult;
  delete: (slug: string) => Promise<{ data: { slug: string } | null; error: string | null }>;
  fetchCatalogProducts: () => Promise<CatalogProduct[]>;
  fetchCatalogProductBySlug: (slug: string) => Promise<CatalogProduct | null>;
};

async function save(path: string, method: "POST" | "PUT", input: ProductMutationInput): MutationResult {
  try {
    const { product } = await api<{ product: ProductDocument }>(path, method, { ...input, image: "" });
    invalidateStoreCatalog();
    return { data: mapDocumentToAdminProduct(product), error: null };
  } catch (error) {
    return { data: null, error: errorMessage(error, "Impossible d'enregistrer le produit.") };
  }
}

const repository: ProductRepository = {
  isConfigured: () => true,
  fetchAll: fetchAdminProducts,
  fetchBySlug: fetchAdminProductBySlug,
  create: (input) => save("products", "POST", input),
  update: (slug, input) => save(`products/${encodeURIComponent(slug)}`, "PUT", input),
  delete: async (slug) => {
    try {
      await api(`products/${encodeURIComponent(slug)}`, "DELETE");
      invalidateStoreCatalog();
      return { data: { slug }, error: null };
    } catch (error) {
      return { data: null, error: errorMessage(error, "Impossible de supprimer le produit.") };
    }
  },
  fetchCatalogProducts,
  fetchCatalogProductBySlug,
};

export function getProductRepository(): ProductRepository {
  return repository;
}

export function getActiveProductBackendLabel(): string {
  return "Cloudflare D1";
}
