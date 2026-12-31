import { z } from "zod";
import type { ProductMutationInput } from "./types";
import { MAX_PRODUCT_NAME, MAX_PRODUCT_DESCRIPTION, MAX_SIZE_LABEL, MAX_PRODUCT_SIZES, MAX_PRODUCT_PHOTOS } from "./limits";
import { DEFAULT_PRODUCT_CATEGORY } from "./utils";

function coerceNumber(defaultValue = 0) {
  return z
    .preprocess((value) => {
      if (typeof value === "number") return value;
      if (typeof value === "string" && value !== "") {
        const parsedValue = Number(value);
        return Number.isFinite(parsedValue) ? parsedValue : defaultValue;
      }
      return defaultValue;
    }, z.number())
    .catch(defaultValue);
}

export const productSchema = z.object({
  slug: z.string().optional(),
  brand: z.string().optional().transform((value) => value?.trim() || "BLOC 212"),
  gender: z.enum(["Homme", "Femme"]).optional(),
  category: z.string().optional().transform((value) => value?.trim() || DEFAULT_PRODUCT_CATEGORY),
  name: z.string().max(MAX_PRODUCT_NAME, "Nom trop long").optional().transform((value) => value?.trim() || "Produit sans nom"),
  priceValue: coerceNumber(0),
  compareAtPriceValue: coerceNumber(0).optional(),
  description: z.string().max(MAX_PRODUCT_DESCRIPTION, "Description trop longue").optional().transform((value) => value?.trim() || ""),
  image: z.string().optional().transform((value) => value?.trim() || ""),
  gallery: z.array(z.object({ src: z.string(), alt: z.string().max(200) })).max(MAX_PRODUCT_PHOTOS).optional().default([]),
  stockBySize: z.record(z.string().min(1).max(MAX_SIZE_LABEL), coerceNumber(0)).refine(value => Object.keys(value).length <= MAX_PRODUCT_SIZES, "Maximum 40 tailles").optional().default({}),
  badge: z
    .object({
      label: z.string(),
      tone: z.enum(["primary", "tertiary", "error"]),
    })
    .optional(),
  soldOut: z.boolean().optional(),
  hidden: z.boolean().optional(),
  authenticityLabel: z.string().optional(),
  deliveryLabel: z.string().optional(),
  deliveryRegion: z.string().optional(),
}) satisfies z.ZodType<ProductMutationInput>;

export type ProductFormData = ProductMutationInput;
