import { adminLogin, account, customers, dashboard, logout, me } from "./auth";
import { addFavorites, listFavorites, removeFavorites } from "./favorites";
import { HttpError, json, type Env } from "./http";
import { createOrder, getOrder, listOrders, myOrders, updateOrder } from "./orders";
import { deleteProduct, getProduct, listProducts, productImage, saveProduct } from "./products";
import { pushKey, subscribe } from "./push";

async function route(request: Request, env: Env, context: ExecutionContext) {
  const url = new URL(request.url);
  const method = request.method;

  // Protection CSRF : les ecritures doivent venir de la meme origine.
  const origin = request.headers.get("Origin");
  if (method !== "GET" && origin && origin !== url.origin && origin !== env.DEV_ORIGIN) throw new HttpError(403, "Origine refusee.");

  const [resource, id, extra] = url.pathname.replace(/^\/api\//, "").split("/").map(decodeURIComponent);
  if (extra) {
    if (method === "GET" && resource === "products" && extra === "image") return productImage(request, env, id);
    throw new HttpError(404, "Introuvable.");
  }
  const endpoint = `${method} ${resource}${id ? "/:id" : ""}`;

  if (resource === "auth") {
    if (method === "POST" && id === "admin") return adminLogin(request,env);
    if (method === "GET" && id === "me") return me(request, env);
    if (method === "POST" && id === "logout") return logout(request, env);
  }
  if (resource === "push") {
    if (method === "GET" && id === "key") return pushKey(request, env);
    if (method === "POST" && id === "subscribe") return subscribe(request, env);
  }

  switch (endpoint) {
    case "GET account":
    case "POST account": return account(request,env);
    case "GET clients": return customers(request,env);
    case "GET dashboard": return dashboard(request,env);
    case "GET products":
      return listProducts(request, env);
    case "POST products":
      return saveProduct(request, env);
    case "GET products/:id":
      return getProduct(request, env, id);
    case "PUT products/:id":
      return saveProduct(request, env, id);
    case "DELETE products/:id":
      return deleteProduct(request, env, id);
    case "GET orders":
      return listOrders(request, env);
    case "POST orders":
      return createOrder(request, env, context);
    case "GET orders/:id":
      return id === "mine" ? myOrders(request, env) : getOrder(env, id);
    case "PATCH orders/:id":
      return updateOrder(request, env, id);
    case "GET favorites":
      return listFavorites(request, env);
    case "POST favorites":
      return addFavorites(request, env);
    case "DELETE favorites":
      return removeFavorites(request, env);
    case "DELETE favorites/:id":
      return removeFavorites(request, env, id);
    default:
      throw new HttpError(404, "Introuvable.");
  }
}

const worker: ExportedHandler<Env> = {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    // Anciennes adresses /produit/<slug> (liens partages, moteurs de recherche).
    const slug = url.pathname.match(/^\/produit\/([a-z0-9-]+)\/?$/)?.[1];
    if (slug) return Response.redirect(`${url.origin}/produit?slug=${slug}`, 301);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      return await route(request, env, context);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: "Erreur serveur." }, 500);
    }
  },
};

export default worker;
