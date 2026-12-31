"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function standaloneAdmin() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function subscribeStandalone(callback: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function useAdminInstall() {
  const prompt = useRef<InstallEvent | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState("");
  const standalone = useSyncExternalStore(subscribeStandalone, standaloneAdmin, () => false);

  useEffect(() => {
    const capture = (event: Event) => {
      event.preventDefault();
      prompt.current = event as InstallEvent;
    };
    const done = () => {
      prompt.current = null;
      dialog.current?.close();
      setInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", done);
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("/admin-sw.js", { scope: "/coin", updateViaCache: "none" })
        .catch(error => console.warn("Service worker Admin indisponible", error));
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  async function install() {
    const event = prompt.current;
    if (event) {
      prompt.current = null;
      try {
        await event.prompt();
        if ((await event.userChoice).outcome === "accepted") setInstalled(true);
        return;
      } catch {
        // Le navigateur peut invalider une invitation après une navigation.
      }
    }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setHelp(!window.isSecureContext
      ? "Ouvrez cette page en HTTPS pour installer l’application."
      : ios
        ? "Dans Safari, touchez Partager, puis Sur l’écran d’accueil. Activez Ouvrir comme app web si proposé, puis touchez Ajouter."
        : "Dans Chrome ou Edge, ouvrez le menu du navigateur et choisissez Installer l’application ou Ajouter à l’écran d’accueil. Si l’option manque, ouvrez directement /coin et vérifiez si l’application est déjà installée.");
    dialog.current?.showModal();
  }

  const hidden = installed || standalone;
  return {
    button: hidden ? null : (
      <button type="button" onClick={install} className="my-3 flex min-h-11 w-full items-center justify-center gap-2 border border-[#784331] bg-[var(--surface-soft)] px-2 py-3 text-sm font-semibold text-[var(--primary-strong)] hover:border-[#f5838a]">
        <Download size={18} aria-hidden="true" /> Télécharger l’application
      </button>
    ),
    instructions: (
      <dialog ref={dialog} aria-labelledby="admin-install-title" className="m-auto w-[90vw] max-w-sm border border-[#784331] bg-[var(--surface)] p-6 text-white backdrop:bg-black/75">
        <h2 id="admin-install-title" className="text-xl font-bold">Installer BLOC 212 Admin</h2>
        <p className="my-5 text-sm leading-6 text-[var(--foreground)]">{help}</p>
        <form method="dialog"><button className="w-full bg-[#f0404b] p-3 font-bold text-black">Fermer</button></form>
      </dialog>
    ),
  };
}
