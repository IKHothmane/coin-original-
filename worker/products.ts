import { buildProductDocument, type ProductDocument } from "../src/lib/products/document";
import type { ProductMutationInput } from "../src/lib/products/types";
import { MAX_PHOTO_CHARS, MAX_PRODUCT_PHOTOS, MAX_PRODUCT_BYTES, MAX_PRODUCT_REQUEST_BYTES, MAX_PRICE, MAX_STOCK_QUANTITY, MAX_PRODUCT_NAME, MAX_PRODUCT_DESCRIPTION, MAX_SIZE_LABEL, MAX_PRODUCT_SIZES } from "../src/lib/products/limits";
import { isDepartment, SUBCATEGORIES, slugifyProductName } from "../src/lib/products/utils";
import { getUser, requireAdmin } from "./auth";
import { HttpError, json, readJson, text, type Env } from "./http";

/** La photo principale est la première de la galerie : on ne la stocke qu'une fois. */
export function parseProduct(data: string): ProductDocument {
  const product = JSON.parse(data) as ProductDocument;
  product.image ||= product.gallery?.[0]?.src ?? "";
  return product;
}

export async function findProduct(env: Env, slug: string) {
  const row = await env.DB.prepare("SELECT data FROM products WHERE slug = ?").bind(slug).first<{ data: string }>();
  return row ? parseProduct(row.data) : null;
}

export async function listProducts(request: Request, env: Env) {
  const view = new URL(request.url).searchParams.get("view");
  if (view === "summary" || view === "admin-summary") {
    // A public catalogue contains only visible products and no embedded photos.
    if (view === "admin-summary") await requireAdmin(request, env);
    const { results } = await env.DB.prepare(`WITH catalog AS (
      SELECT slug, updated_at, created_at, json_remove(data, '$.image', '$.gallery') AS data,
        coalesce(nullif(json_extract(data,'$.image'),''), json_extract(data,'$.gallery[0].src'),'') AS src
      FROM products ${view === "summary" ? "WHERE hidden=0" : ""}
      ORDER BY created_at DESC
    ) SELECT slug, updated_at, data,
      CASE WHEN src LIKE 'data:%' THEN 1 ELSE 0 END AS inline_image,
      CASE WHEN src LIKE 'data:%' THEN '' ELSE src END AS image FROM catalog ORDER BY created_at DESC`
    ).all<{ slug: string; updated_at: number; data: string; inline_image: number; image: string }>();
    return json({ products: results.map(row => {
      const product = JSON.parse(row.data) as ProductDocument;
      const image = row.inline_image ? `/api/products/${encodeURIComponent(row.slug)}/image?v=${row.updated_at}` : row.image;
      return { ...product, image, gallery: image ? [{ src: image, alt: product.name }] : [] };
    }) });
  }
  const isAdmin = (await getUser(request, env))?.role === "admin";
  const { results } = await env.DB.prepare(
    `SELECT data FROM products ${isAdmin ? "" : "WHERE hidden = 0"} ORDER BY created_at DESC`,
  ).all<{ data: string }>();
  return json({ products: results.map((row) => parseProduct(row.data)) });
}

export async function getProduct(request: Request, env: Env, slug: string) {
  const product = await findProduct(env, slug);
  if (!product || (product.hidden && (await getUser(request, env))?.role !== "admin")) {
    throw new HttpError(404, "Produit introuvable.");
  }
  return json({ product });
}

/** Sert la photo d'un produit : les commandes gardent ce lien au lieu de copier la photo. */
export async function productImage(request: Request, env: Env, slug: string) {
  const src = (await findProduct(env, slug))?.image;
  if (!src) throw new HttpError(404, "Image introuvable.");
  const inline = src.match(/^data:(image\/(?:webp|png|jpeg));base64,(.+)$/);
  if (!inline) return Response.redirect(new URL(src, request.url).toString(), 302);
  return new Response(Uint8Array.from(atob(inline[2]), (char) => char.charCodeAt(0)), {
    headers: { "Content-Type": inline[1], "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" },
  });
}

function safeImage(src: string) {
  if (src.startsWith("data:")) return src.length <= MAX_PHOTO_CHARS && /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(src);
  if (src.length > 2048) return false;
  if (src.startsWith("/") && !src.startsWith("//") && !src.includes("\\")) return true;
  try { return new URL(src).protocol === "https:"; } catch { return false; }
}

/** Validate before accessing D1, and keep only the data needed for the product. */
export function validateProductInput(raw: Record<string, unknown>, existingSlug?: string): ProductMutationInput {
  const input = raw as unknown as ProductMutationInput;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const slug = existingSlug ?? slugifyProductName(text(input.slug) || name);
  if (!name || name.length > MAX_PRODUCT_NAME || !slug || slug.length > 200 || !Number.isFinite(input.priceValue) || input.priceValue <= 0 || input.priceValue > MAX_PRICE) {
    throw new HttpError(400, `Nom (max. ${MAX_PRODUCT_NAME} caracteres) et prix positif (max. ${MAX_PRICE} MAD) obligatoires.`);
  }
  if (input.gender !== undefined && (!isDepartment(input.gender) || !SUBCATEGORIES.some(c => c.id === input.category))) {
    throw new HttpError(400, "Choisissez Homme ou Femme et une sous-catégorie valide.");
  }
  if (typeof input.brand !== "string" || input.brand.length > 120 || typeof input.category !== "string" || input.category.length > 100 ||
      !input.stockBySize || typeof input.stockBySize !== "object" || Array.isArray(input.stockBySize) ||
      Object.entries(input.stockBySize).some(([size, q]) => !size.trim() || size.length > MAX_SIZE_LABEL ||
        ["__proto__", "constructor", "prototype"].includes(size.toLowerCase()) || !Number.isSafeInteger(q) || q < 0 || q > MAX_STOCK_QUANTITY) ||
      Object.keys(input.stockBySize).length > MAX_PRODUCT_SIZES) {
    throw new HttpError(400, "Marque, categorie ou tailles invalides (40 tailles max.).");
  }
  const boundedText = (value: unknown, maximum: number) => value === undefined || (typeof value === "string" && value.length <= maximum);
  if (!boundedText(input.description, MAX_PRODUCT_DESCRIPTION) || !boundedText(input.authenticityLabel, 120) ||
      !boundedText(input.deliveryLabel, 120) || !boundedText(input.deliveryRegion, 120) ||
      (input.compareAtPriceValue !== undefined && (!Number.isFinite(input.compareAtPriceValue) || input.compareAtPriceValue < 0 || input.compareAtPriceValue > MAX_PRICE)) ||
      (input.hidden !== undefined && typeof input.hidden !== "boolean") || (input.soldOut !== undefined && typeof input.soldOut !== "boolean") ||
      (input.badge !== undefined && (!input.badge || typeof input.badge.label !== "string" || input.badge.label.length > 80 || !["primary", "tertiary", "error"].includes(input.badge.tone)))) {
    throw new HttpError(400, `Informations produit invalides (description : ${MAX_PRODUCT_DESCRIPTION} caracteres max.).`);
  }
  if (!Array.isArray(input.gallery) || input.gallery.length < 1 || input.gallery.length > MAX_PRODUCT_PHOTOS ||
      input.gallery.some(item => !item || typeof item.src !== "string" || typeof item.alt !== "string" || item.alt.length > 200 || !safeImage(item.src))) {
    throw new HttpError(400, "Ajoutez 1 a 5 photos valides (45 Ko par photo compressee, ou URL HTTPS). Rechargez le formulaire si necessaire.");
  }
  const gallery = [...new Map(input.gallery.map(item => [item.src, { src: item.src, alt: item.alt }])).values()];
  const { badge } = input;
  return { ...input, slug, name, gallery, image: gallery[0].src, ...(badge ? { badge: { label: badge.label, tone: badge.tone } } : {}) };
}

export async function saveProduct(request: Request, env: Env, existingSlug?: string) {
  await requireAdmin(request, env);
  const input = validateProductInput(await readJson(request, MAX_PRODUCT_REQUEST_BYTES), existingSlug);
  const slug = input.slug!;
  const existing = await findProduct(env, slug);
  if (!existingSlug && existing) throw new HttpError(409, "Un produit porte deja ce nom.");
  if (existingSlug && !existing) throw new HttpError(404, "Produit introuvable.");

  const product = buildProductDocument(input, existing?.createdAt);
  const serialized = JSON.stringify({ ...product, image: "" });
  if (new TextEncoder().encode(serialized).length > MAX_PRODUCT_BYTES)
    throw new HttpError(413, "Fiche produit trop volumineuse. Reduisez les photos.");
  const result = existingSlug
    ? await env.DB.prepare("UPDATE products SET data=?, hidden=?, updated_at=? WHERE slug=?")
        .bind(serialized, product.hidden ? 1 : 0, product.updatedAt, slug).run()
    : await env.DB.prepare("INSERT INTO products (slug, data, hidden, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(slug) DO NOTHING")
        .bind(slug, serialized, product.hidden ? 1 : 0, product.createdAt, product.updatedAt).run();
  if (!result.meta.changes) throw new HttpError(existingSlug ? 404 : 409, existingSlug ? "Produit introuvable." : "Un produit porte deja ce nom.");
  return json({ product }, existing ? 200 : 201);
}

export async function deleteProduct(request: Request, env: Env, slug: string) {
  await requireAdmin(request, env);
  await env.DB.prepare("DELETE FROM products WHERE slug = ?").bind(slug).run();
  return json({ slug });
}
