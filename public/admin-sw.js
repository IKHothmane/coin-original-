// One admin-only registration for installation and push; no private caches.
importScripts("/admin-push-sw.js");
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
// Les commandes, les sessions et les pages privées ne sont jamais mises en cache.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !/^\/coin(?:\/|$)/.test(url.pathname)) return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BLOC 212 Admin</title><body style="background:#110f10;color:white;font:18px system-ui;padding:10vw"><h1>BLOC 212 Admin</h1><p>Connexion perdue. Reconnectez-vous à Internet pour accéder à la boutique.</p><a style="color:#f5838a" href="/coin">Réessayer</a></body></html>',
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  )));
});
