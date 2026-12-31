import { api } from "@/lib/api";

function decodeKey(value: string) {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export async function enableAdminNotifications() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    throw new Error("Ce navigateur ne gere pas les notifications. Sur iPhone, ajoutez d'abord le site a l'ecran d'accueil.");
  }
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("Notifications refusees par le navigateur.");
  }

  const { publicKey } = await api<{ publicKey: string }>("push/key");
  const registration = await navigator.serviceWorker.register("/admin-sw.js", { scope: "/coin" });
  const worker = registration.installing ?? registration.waiting;
  if (!registration.active && worker) {
    await new Promise<void>((resolve, reject) => {
      function checkState() {
        if (worker?.state === "activated") resolve();
        else if (worker?.state === "redundant") reject(new Error("Activation impossible."));
        else return;
        worker.removeEventListener("statechange", checkState);
      }
      worker.addEventListener("statechange", checkState);
      checkState();
    });
  }
  const subscription = await registration.pushManager.getSubscription() ?? await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeKey(publicKey),
  });
  await api("push/subscribe", "POST", { endpoint: subscription.endpoint });
}
