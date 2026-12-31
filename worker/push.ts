import { requireAdmin } from "./auth";
import { HttpError, json, readJson, text, type Env } from "./http";

// Web Push sans contenu : seule la signature VAPID est necessaire,
// le service worker affiche une alerte generique sans ouvrir une session.

function base64url(value: Uint8Array | string) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function vapidHeader(env: Env, endpoint: string) {
  const data = `${base64url(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${base64url(
    JSON.stringify({
      aud: new URL(endpoint).origin,
      exp: Math.floor(Date.now() / 1000) + 12 * 3600,
      sub: env.VAPID_SUBJECT ?? "https://coinoriginal.shop",
    }),
  )}`;
  const algorithm = { name: "ECDSA", namedCurve: "P-256" };
  const key = await crypto.subtle.importKey("jwk", JSON.parse(env.VAPID_PRIVATE_JWK!), algorithm, false, ["sign"]);
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(data));
  return `vapid t=${data}.${base64url(new Uint8Array(signature))}, k=${env.VAPID_PUBLIC_KEY}`;
}

export async function notifyAdmins(env: Env) {
  if (!env.VAPID_PRIVATE_JWK || !env.VAPID_PUBLIC_KEY) return;
  const { results } = await env.DB.prepare(
    `SELECT endpoint FROM admin_devices WHERE (SELECT notifications FROM admin_preferences WHERE id=1)=1`,
  ).all<{ endpoint: string }>();

  const outcomes = await Promise.allSettled(
    results.filter(({endpoint})=>validPushEndpoint(endpoint)).map(async ({ endpoint }) => {
      const response = await fetch(endpoint, {
        method: "POST",
        redirect: "error",
        headers: { Authorization: await vapidHeader(env, endpoint), TTL: "86400", Urgency: "high" },
      });
      if (response.status === 404 || response.status === 410) {
        await env.DB.prepare("DELETE FROM admin_devices WHERE endpoint = ?").bind(endpoint).run();
      } else if (!response.ok) {
        console.error("Echec notification push", response.status);
      }
    }),
  );
  for (const outcome of outcomes) {
    if (outcome.status === "rejected") console.error("Echec notification push: requete refusee ou indisponible");
  }
}

export async function pushKey(request: Request, env: Env) {
  await requireAdmin(request, env);
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_JWK) throw new HttpError(503, "Notifications non configurees.");
  return json({ publicKey: env.VAPID_PUBLIC_KEY });
}

/** Prevent use of the admin subscription endpoint as an arbitrary outbound HTTP relay. */
export function validPushEndpoint(endpoint: string) {
  try {
    const url=new URL(endpoint);
    if(url.protocol!=="https:" || url.port || url.username || url.password || url.hash || url.pathname==="/") return false;
    const host=url.hostname;
    return host==="fcm.googleapis.com" || host==="updates.push.services.mozilla.com" || host.endsWith(".push.services.mozilla.com") || host==="web.push.apple.com" || host.endsWith(".push.apple.com") || host.endsWith(".notify.windows.com");
  } catch {return false;}
}

export async function subscribe(request: Request, env: Env) {
  await requireAdmin(request, env);
  const endpoint = text((await readJson(request)).endpoint, 2000);
  if (!validPushEndpoint(endpoint)) throw new HttpError(400, "Abonnement invalide.");
  await env.DB.prepare("INSERT OR REPLACE INTO admin_devices (endpoint, created_at) VALUES (?, ?)")
    .bind(endpoint, Date.now())
    .run();
  return json({ ok: true });
}
