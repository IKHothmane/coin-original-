import { requireUser } from "./auth";
import { json, readJson, text, type Env } from "./http";

export async function listFavorites(request: Request, env: Env) {
  const user = await requireUser(request, env);
  const { results } = await env.DB.prepare("SELECT slug FROM favorites WHERE user_id = ? ORDER BY created_at DESC")
    .bind(user.id)
    .all<{ slug: string }>();
  return json({ slugs: results.map((row) => row.slug) });
}

export async function addFavorites(request: Request, env: Env) {
  const user = await requireUser(request, env);
  const body = await readJson(request);
  const slugs = (Array.isArray(body.slugs) ? body.slugs : []).slice(0, 200).map((slug) => text(slug)).filter(Boolean);
  if (slugs.length) {
    const statement = env.DB.prepare("INSERT OR IGNORE INTO favorites (user_id, slug, created_at) VALUES (?, ?, ?)");
    await env.DB.batch(slugs.map((slug) => statement.bind(user.id, slug, Date.now())));
  }
  return json({ ok: true });
}

export async function removeFavorites(request: Request, env: Env, slug?: string) {
  const user = await requireUser(request, env);
  await (slug
    ? env.DB.prepare("DELETE FROM favorites WHERE user_id = ? AND slug = ?").bind(user.id, slug)
    : env.DB.prepare("DELETE FROM favorites WHERE user_id = ?").bind(user.id)
  ).run();
  return json({ ok: true });
}
