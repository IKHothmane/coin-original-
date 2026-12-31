import { api } from "@/lib/api";

function decodeKey(value: string) {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
function supportsPush() {
  return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}
async function activeRegistration() {
  const registration = await navigator.serviceWorker.register("/admin-sw.js", {scope:"/coin", updateViaCache:"none"});
  if (registration.active) return registration;
  const worker = registration.installing ?? registration.waiting;
  if (!worker) throw new Error("Service worker indisponible. Rechargez l'application.");
  await new Promise<void>((resolve,reject)=>{
    const timeout = window.setTimeout(()=>finish(new Error("Activation trop longue. Reessayez.")),12000);
    const finish=(error?: Error)=>{window.clearTimeout(timeout);worker.removeEventListener("statechange",check);if(error)reject(error);else resolve();};
    const check=()=>{if(worker.state==="activated")finish();else if(worker.state==="redundant")finish(new Error("Activation impossible."));};
    worker.addEventListener("statechange",check);check();
  });
  return registration;
}
function sameKey(subscription: PushSubscription, publicKey: Uint8Array) {
  const key=subscription.options.applicationServerKey;
  if(!key)return false;
  const bytes=new Uint8Array(key);return bytes.length===publicKey.length && bytes.every((n,i)=>n===publicKey[i]);
}
async function registerEndpoint(subscription: PushSubscription) {
  await api("push/subscribe","POST",{endpoint:subscription.endpoint});
}
/** Restore a previously granted and subscribed device; never request permission on load. */
export async function syncAdminNotifications(): Promise<boolean> {
  if(!supportsPush() || Notification.permission!=="granted") return false;
  const registration=await navigator.serviceWorker.getRegistration("/coin");
  const subscription=await registration?.pushManager.getSubscription();
  if(!subscription)return false;
  const {publicKey}=await api<{publicKey:string}>("push/key");
  if(!sameKey(subscription,decodeKey(publicKey)))return false;
  await registerEndpoint(subscription);
  return true;
}
export async function enableAdminNotifications() {
  if(!supportsPush())throw new Error("Ce navigateur ne gere pas les notifications. Sur iPhone, installez d'abord l'application sur l'ecran d'accueil.");
  if(Notification.permission!=="granted" && await Notification.requestPermission()!=="granted")throw new Error("Notifications refusees. Autorisez-les dans les reglages du telephone ou du navigateur.");
  const {publicKey}=await api<{publicKey:string}>("push/key");
  const key=decodeKey(publicKey);
  const registration=await activeRegistration();
  let subscription=await registration.pushManager.getSubscription();
  if(subscription && !sameKey(subscription,key)) {await subscription.unsubscribe();subscription=null;}
  subscription ??= await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  await registerEndpoint(subscription);
}
