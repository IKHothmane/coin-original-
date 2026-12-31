self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let body = "Une nouvelle commande est arrivee.";
      try {
        const response = await fetch("/api/orders", { credentials: "same-origin" });
        const order = (await response.json()).orders[0];
        const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
        body = `${order.customer.fullName} - ${count} article(s) - ${order.total.toFixed(0)} DH`;
      } catch {
        // Session expiree : on affiche le message generique.
      }
      await self.registration.showNotification("Nouvelle commande", {
        body,
        icon: "/admin-192.png",
        tag: "admin-orders",
        renotify: true,
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/coin/orders"));
});
