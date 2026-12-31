import type { CustomerInfo, Order, OrderItem, OrderStatus } from "../src/lib/orders/types";
import { getUser, requireAdmin, requireUser } from "./auth";
import { clientIp, HttpError, json, rateLimit, readJson, text, type Env } from "./http";
import { findProduct } from "./products";
import { notifyAdmins } from "./push";

const STATUSES: OrderStatus[] = ["pending", "waiting", "processing", "shipped", "delivered", "cancelled"];

type OrderRow = {
  id: string;
  customer: string;
  items: string;
  total: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
};

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    customer: JSON.parse(row.customer),
    items: JSON.parse(row.items),
    total: row.total,
    status: row.status,
    paymentMethod: "cash_on_delivery",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Le prix vient toujours du serveur, jamais du navigateur. */
async function priceItem(env: Env, raw: unknown): Promise<OrderItem> {
  const item = (raw ?? {}) as Record<string, unknown>;
  const slug = text(item.slug);
  const quantity = Number(item.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    throw new HttpError(400, "Quantite invalide.");
  }

  const product = await findProduct(env, slug);
  if (!product || product.hidden || product.soldOut) {
    throw new HttpError(409, "Un article de votre panier n'est plus disponible.");
  }

  return {
    id: text(item.id) || slug,
    slug,
    name: product.name,
    brand: product.brand,
    size: text(item.size, 20),
    price: product.priceValue,
    quantity,
    // Jamais la photo elle-même : elle pèserait des dizaines de Ko dans chaque commande.
    image: product.image.startsWith("data:") ? `/api/products/${encodeURIComponent(slug)}/image` : product.image,
  };
}

export async function createOrder(request: Request, env: Env, context: ExecutionContext) {
  await rateLimit(env, `order:${clientIp(request)}`, 60, 3600);
  const body = await readJson(request);
  const raw = (body.customer ?? {}) as Record<string, unknown>;
  const customer: CustomerInfo = {
    fullName: text(raw.fullName, 120),
    email: text(raw.email, 254) || undefined,
    phone: text(raw.phone, 30),
    city: text(raw.city, 100),
    address: text(raw.address, 300),
    notes: text(raw.notes, 500) || undefined,
  };
  if (!customer.fullName || !customer.phone || !customer.city) {
    throw new HttpError(400, "Nom, telephone et ville obligatoires.");
  }
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
    throw new HttpError(400, "Panier vide ou invalide.");
  }

  const items = await Promise.all(body.items.map((item) => priceItem(env, item)));
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const user = await getUser(request, env);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await env.DB.prepare(
    "INSERT INTO orders (id, user_id, customer, items, total, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(id, user?.role === "customer" ? user.id : null, JSON.stringify(customer), JSON.stringify(items), total, now, now)
    .run();
  context.waitUntil(notifyAdmins(env));
  // Les compteurs anti-abus expirés ne servent plus à rien.
  context.waitUntil(
    env.DB.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").bind(Math.floor(Date.now() / 1000)).run(),
  );

  const order: Order = {
    id,
    customer,
    items,
    total,
    status: "pending",
    paymentMethod: "cash_on_delivery",
    createdAt: now,
    updatedAt: now,
  };
  return json({ order }, 201);
}

export async function listOrders(request: Request, env: Env) {
  await requireAdmin(request, env);
  const { results } = await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 1000").all<OrderRow>();
  return json({ orders: results.map(toOrder) });
}

export async function myOrders(request: Request, env: Env) {
  const user = await requireUser(request, env);
  // Les anciennes commandes ne sont rattachees par email que si celui-ci est verifie.
  const { results } = await env.DB.prepare(
    `SELECT * FROM orders WHERE user_id = ?1
       OR (?3 = 1 AND lower(json_extract(customer, '$.email')) = ?2)
     ORDER BY created_at DESC`,
  )
    .bind(user.id, user.email, user.email_verified)
    .all<OrderRow>();
  return json({ orders: results.map(toOrder) });
}

/** Suivi public : la reference (UUID aleatoire) sert de secret. */
export async function getOrder(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first<OrderRow>();
  if (!row) throw new HttpError(404, "Commande introuvable.");
  return json({ order: toOrder(row) });
}

export async function updateOrder(request: Request, env: Env, id: string) {
  await requireAdmin(request, env);
  const status = (await readJson(request)).status as OrderStatus;
  if (!STATUSES.includes(status)) throw new HttpError(400, "Statut invalide.");
  const result = await env.DB.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, new Date().toISOString(), id)
    .run();
  if (!result.meta.changes) throw new HttpError(404, "Commande introuvable.");
  return json({ ok: true });
}
