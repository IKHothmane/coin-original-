"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, X } from "lucide-react";
import { api } from "@/lib/api";
import { enableAdminNotifications, syncAdminNotifications } from "@/lib/push";

type Latest = { id: string; name: string; total: number; createdAt: string } | null;

const STORAGE_KEY = "coin:admin-last-order";
const INTERVAL = 20_000;

function beep() {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = 880;
    volume.gain.setValueAtTime(0.2, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.5);
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.5);
    tone.onended = () => void audio.close();
  } catch {
    // Son bloqué tant que la page n'a pas été touchée.
  }
}

/** Notification du navigateur ; même « tag » que le push pour ne pas doubler. */
async function notify(body: string) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const registration = await navigator.serviceWorker?.getRegistration("/coin");
  await registration?.showNotification("Nouvelle commande", { body, icon: "/admin-192.png", tag: "admin-orders" });
}

/** Cloche de l'en-tête admin : active les notifications et signale les nouvelles commandes. */
export function OrderAlerts() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() =>
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported",
  );
  const [pushReady, setPushReady] = useState(false);
  const pushReadyRef = useRef(false);
  const updateReady = (ready: boolean) => {pushReadyRef.current=ready;setPushReady(ready);};
  useEffect(()=>{let cancelled=false;void syncAdminNotifications().then(ready=>{if(!cancelled)updateReady(ready);}).catch(()=>{});return()=>{cancelled=true;};},[]);
  const [order, setOrder] = useState<Latest>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const { latest } = await api<{ latest: Latest }>("dashboard");
        if (cancelled) return;
        const seen = window.localStorage.getItem(STORAGE_KEY);
        const current = latest?.createdAt ?? "0";
        window.localStorage.setItem(STORAGE_KEY, seen && seen > current ? seen : current);
        // Première visite : on note la dernière commande sans alerter.
        if (!latest || !seen || current <= seen) return;
        setOrder(latest);
        beep();
        if (!pushReadyRef.current) await notify("Une nouvelle commande est arrivee.");
      } catch {
        // Hors ligne ou session expirée : on réessaie au tour suivant.
      }
    };
    void check();
    const timer = setInterval(check, INTERVAL);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const enable = async () => {
    try {
      await enableAdminNotifications();
      await api("account", "POST", { action: "notifications", enabled: true });
      updateReady(true);
      setMessage("Notifications push activees, meme lorsque l’application est fermee.");
    } catch (error) {
      const granted = "Notification" in window && Notification.permission === "granted";
      setMessage(
        granted
          ? `Alertes actives tant que l'admin est ouvert. En arrière-plan : ${(error as Error).message}`
          : (error as Error).message,
      );
    }
    if ("Notification" in window) setPermission(Notification.permission);
  };

  return (
    <>
      {permission === "granted" && pushReady ? (
        <Link href="/coin/orders" aria-label="Commandes" className="relative flex h-10 w-10 items-center justify-center">
          <Bell size={20} />
        </Link>
      ) : (
        <button type="button" onClick={() => void enable()} aria-label="Activer les notifications" className="relative flex h-10 w-10 items-center justify-center">
          <BellRing size={20} className="text-[var(--primary)]" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--primary)]" />
        </button>
      )}

      {message || order ? (
        <div role="status" className="fixed inset-x-3 top-[4.5rem] z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-[var(--foreground)] p-3 text-sm text-[var(--background)] shadow-2xl">
          {order ? (
            <Link href={`/coin/orders?ref=${encodeURIComponent(order.id)}`} onClick={() => setOrder(null)} className="flex flex-1 items-center gap-3 !text-[var(--background)]">
              <BellRing size={20} aria-hidden="true" />
              <span>
                <strong className="block">Nouvelle commande</strong>
                {order.name} · {order.total.toLocaleString("fr-FR")} DH
              </span>
            </Link>
          ) : (
            <p className="flex-1">{message}</p>
          )}
          <button type="button" aria-label="Fermer" onClick={() => { setOrder(null); setMessage(""); }} className="flex h-9 w-9 shrink-0 items-center justify-center">
            <X size={16} />
          </button>
        </div>
      ) : null}
    </>
  );
}
