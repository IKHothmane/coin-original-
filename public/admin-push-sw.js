// A push must show a notification immediately, even with the app closed or the admin session expired.
self.addEventListener("push", event => {
  event.waitUntil(self.registration.showNotification("Nouvelle commande", {
    body: "Une nouvelle commande est arrivee. Ouvrez BLOC 212 Admin pour la consulter.",
    icon: "/admin-192.png",
    badge: "/admin-192.png",
    tag: "admin-orders",
    renotify: true,
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async()=>{
    const url=new URL("/coin/orders",self.location.origin).href;
    const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const admin=clients.find(client=>new URL(client.url).origin===self.location.origin && /^\/coin(?:\/|$)/.test(new URL(client.url).pathname));
    if(admin){try{await admin.navigate(url);await admin.focus();return;}catch{/* fallback */}}
    await self.clients.openWindow(url);
  })());
});
