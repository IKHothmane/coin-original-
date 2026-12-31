// Conversions pures : documents Firestore et comptes Firebase Auth vers des requetes D1.

/** Decode une valeur de l'API REST Firestore. */
export function decodeValue(value) {
  if ("nullValue" in value) return null;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("mapValue" in value) return decodeFields(value.mapValue.fields);
  if ("arrayValue" in value) return (value.arrayValue.values ?? []).map(decodeValue);
  return Object.values(value)[0];
}

export function decodeFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
}

function quote(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "0";
  return `'${String(value).replaceAll("'", "''")}'`;
}

function insert(table, row) {
  return `INSERT OR IGNORE INTO ${table} (${Object.keys(row).join(", ")}) VALUES (${Object.values(row).map(quote).join(", ")});`;
}

function toIso(value) {
  const date = new Date(value ?? Date.now());
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

export function productSql({ id, data }) {
  const product = { ...data, slug: data.slug || id };
  return insert("products", {
    slug: product.slug,
    data: JSON.stringify(product),
    hidden: product.hidden ? 1 : 0,
    created_at: Number(product.createdAt) || Date.now(),
    updated_at: Number(product.updatedAt) || Date.now(),
  });
}

const STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];

/** Gere les deux formats presents dans Firestore (site web et ancien format userName/address). */
export function normalizeOrder(data) {
  const address = data.address ?? {};
  const customer = data.customer ?? {
    fullName: data.userName ?? "",
    email: data.userEmail,
    phone: address.phone ?? "",
    city: address.city ?? "",
    address: address.street ?? address.address ?? "",
  };
  const items = (data.items ?? []).map((item, index) => {
    const product = item.product ?? {};
    const slug = String(product.slug ?? item.slug ?? item.productId ?? item.id ?? `item-${index}`);
    return {
      id: String(item.id ?? item.productId ?? slug),
      slug,
      name: String(product.name ?? item.name ?? ""),
      brand: String(product.brand ?? item.brand ?? ""),
      size: String(item.size ?? product.variants?.[0] ?? ""),
      price: Number(product.priceValue ?? product.price ?? item.price) || 0,
      quantity: Number(item.quantity) || 1,
      image: String(product.image ?? item.image ?? product.images?.[0] ?? ""),
    };
  });
  return { customer, items, total: Number(data.total ?? data.totalAmount) || 0 };
}

export function orderSql({ id, data }) {
  const { customer, items, total } = normalizeOrder(data);
  return insert("orders", {
    id,
    customer: JSON.stringify(customer),
    items: JSON.stringify(items),
    total,
    status: STATUSES.includes(data.status) ? data.status : "pending",
    created_at: toIso(data.createdAt),
    updated_at: toIso(data.updatedAt ?? data.createdAt),
  });
}

/** Un element du tableau "users" produit par `firebase auth:export`. */
export function userSql(user, adminEmail) {
  if (!user.email) return null;
  const email = user.email.toLowerCase();
  const google = user.providerUserInfo?.find((provider) => provider.providerId === "google.com");
  const hasPassword = Boolean(user.passwordHash && user.salt);
  return insert("users", {
    id: user.localId,
    email,
    name: user.displayName ?? "",
    role: adminEmail && email === adminEmail.toLowerCase() ? "admin" : "customer",
    email_verified: user.emailVerified ? 1 : 0,
    password_algo: hasPassword ? "firebase" : null,
    password_hash: hasPassword ? user.passwordHash : null,
    password_salt: hasPassword ? user.salt : null,
    google_sub: google?.rawId ?? null,
    created_at: Number(user.createdAt) || Date.now(),
  });
}

export function favoriteSql(userId, slug, favoritedAt) {
  // Le SELECT ignore les favoris d'un compte qui n'a pas ete importe.
  return `INSERT OR IGNORE INTO favorites (user_id, slug, created_at) SELECT id, ${quote(slug)}, ${quote(
    new Date(toIso(favoritedAt)).getTime(),
  )} FROM users WHERE id = ${quote(userId)};`;
}
