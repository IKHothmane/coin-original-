export type Env = {
  DB: D1Database;
  ADMIN_PASSWORD_HASH?: string;
  ADMIN_PASSWORD_SALT?: string;
  ASSETS: Fetcher;
  /** Local uniquement (npm run dev:api) : origine du serveur Next qui relaie /api. */
  DEV_ORIGIN?: string;
  FIREBASE_SCRYPT_SIGNER_KEY?: string;
  FIREBASE_SCRYPT_SALT_SEPARATOR?: string;
  FIREBASE_SCRYPT_ROUNDS?: string;
  FIREBASE_SCRYPT_MEM_COST?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_JWK?: string;
  VAPID_SUBJECT?: string;
};

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export async function readJson(request: Request, maxBytes?: number): Promise<Record<string, unknown>> {
  let text: string;
  if (maxBytes !== undefined) {
    if (Number(request.headers.get("Content-Length")) > maxBytes) throw new HttpError(413, "Requete trop volumineuse.");
    const reader = request.body?.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    text = "";
    if (reader) {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > maxBytes) {
            await reader.cancel();
            throw new HttpError(413, "Requete trop volumineuse.");
          }
          text += decoder.decode(value, { stream: true });
        }
        text += decoder.decode();
      } finally { reader.releaseLock(); }
    }
  } else {
    text = await request.text();
    if (text.length > 1_000_000) throw new HttpError(413, "Requete trop volumineuse.");
  }
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {
    // Traite ci-dessous.
  }
  throw new HttpError(400, "Requete invalide.");
}

export function text(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function rateLimit(env: Env, key: string, limit: number, windowSeconds: number) {
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?3)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN reset_at <= ?2 THEN 1 ELSE count + 1 END,
       reset_at = CASE WHEN reset_at <= ?2 THEN ?3 ELSE reset_at END
     RETURNING count`,
  )
    .bind(key, now, now + windowSeconds)
    .first<{ count: number }>();
  if ((row?.count ?? 0) > limit) throw new HttpError(429, "Trop de tentatives. Reessayez plus tard.");
}

export function clientIp(request: Request) {
  return request.headers.get("CF-Connecting-IP") ?? "local";
}
