"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bell, ChevronRight, Heart, HelpCircle, Instagram, Languages, LogOut,
  MapPin, MessageCircle, Moon, Package, Settings, Shield, ShoppingBag,
  Store, Truck, UserRound, type LucideIcon,
} from "lucide-react";
import { useAuth } from "./auth-context";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeToggle } from "./theme-toggle";
import { getWhatsAppHref } from "@/lib/contact";
import { enableAdminNotifications } from "@/lib/push";
import { api } from "@/lib/api";

type Entry = [LucideIcon, string, string];
const panel = "overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)]";
const row = "flex min-h-14 items-center gap-3 px-4 py-2 text-sm font-semibold";

function Links({ entries }: { entries: Entry[] }) {
  return (
    <div className={panel}>
      {entries.map(([Icon, label, href]) => (
        <Link key={href} href={href} className={`${row} border-b border-[var(--border-soft)] last:border-0 hover:bg-[var(--surface-soft)]`}>
          <Icon size={19} aria-hidden className="text-[var(--muted)]" />
          <span className="flex-1">{label}</span>
          <ChevronRight size={16} aria-hidden className="text-[var(--muted)] rtl:rotate-180" />
        </Link>
      ))}
    </div>
  );
}

function OrderAlerts() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function enable() {
    setBusy(true);
    setMessage("");
    try {
      await enableAdminNotifications();
      await api("account", "POST", { action: "notifications", enabled: true });
      setMessage("Notifications activées sur cet appareil.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Activation impossible.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={`${panel} space-y-3 p-4`}>
      <h2 className="flex items-center gap-2 text-base font-bold"><Bell size={18} /> Nouvelles commandes</h2>
      <p className="text-sm text-[var(--muted)]">Recevez une alerte sur cet appareil, même quand la boutique est fermée.</p>
      <button type="button" disabled={busy} onClick={enable} className="min-h-11 w-full rounded-xl bg-[var(--primary)] px-3 text-sm font-bold text-white disabled:opacity-60">
        {busy ? "Activation en cours…" : "Activer les notifications"}
      </button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </section>
  );
}

export function Profile({ administration = false }: { administration?: boolean }) {
  const { user, loading, logout } = useAuth();
  if (loading) return <p role="status">Chargement…</p>;
  const admin = user?.role === "admin";
  const manage = administration && admin;
  const shortcuts: Entry[] = manage
    ? [[Package, "Commandes", "/coin/orders"], [ShoppingBag, "Produits", "/coin/products"], [Store, "Boutique", "/"]]
    : [[Truck, "Suivi", "/suivi"], [Heart, "Favoris", "/favoris"], [ShoppingBag, "Panier", "/panier"]];
  const account: Entry[] = [];
  if (admin) account.push([Shield, manage ? "Tableau de bord" : "Profil administrateur", manage ? "/coin" : "/coin/settings"]);
  else if (user) account.push([UserRound, "Modifier le profil", "/mon-compte/modifier"], [MapPin, "Mes adresses", "/mon-compte/adresses"], [Package, "Mes commandes", "/mon-compte/commandes"]);
  if (user) account.push([Bell, "Notifications", "/notifications"], [Settings, "Préférences et sécurité", "/mon-compte/parametres"]);

  return (
    <div className="mx-auto max-w-4xl space-y-4 py-4 pb-24">
      <div className="relative isolate flex items-center gap-4 overflow-hidden rounded-3xl bg-[#161619] p-5 text-white sm:p-7">
        <div aria-hidden className="absolute -right-16 -top-16 -z-10 size-56 rounded-full border-[36px] border-[#e30613]/30" />
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[var(--primary)] text-xl font-bold">
          {user?.displayName?.trim().slice(0, 1).toUpperCase() || (admin ? <Shield /> : <UserRound />)}
        </span>
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/75">BLOC 212 · {admin ? "Administration" : "Espace client"}</p>
          <div className="mt-1 text-xl font-bold">{user?.displayName || (admin ? "Administrateur" : "Mon espace")}</div>
          {user?.email && <p className="text-sm text-white/80">{user.email}</p>}
        </div>
      </div>
      <nav aria-label="Accès rapides" className="grid grid-cols-3 gap-2">
        {shortcuts.map(([Icon, label, href]) => (
          <Link key={href} href={href} className={`${panel} flex flex-col items-center justify-center gap-2 py-4 text-xs font-semibold hover:border-[var(--primary)] sm:text-sm`}>
            <Icon size={22} className="text-[var(--primary)]" />{label}
          </Link>
        ))}
      </nav>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="space-y-4">
          {account.length > 0 && <Links entries={account} />}
          {!manage && <Links entries={[[HelpCircle, "Aide et questions fréquentes", "/faq"], [MessageCircle, "WhatsApp", getWhatsAppHref()], [Instagram, "Instagram", "https://www.instagram.com/coinoriginal_"]]} />}
        </div>
        <div className="space-y-4">
          {manage && <OrderAlerts />}
          <div className={panel}>
            <div className={row}><Moon size={18} /><span className="flex-1">Thème</span><ThemeToggle /></div>
            {!manage && <div className={`${row} border-t border-[var(--border-soft)]`}><Languages size={18} /><span className="flex-1">Langue</span><LanguageSwitcher /></div>}
          </div>
          {user && <button type="button" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-[var(--primary)] hover:bg-[var(--primary-soft)]" onClick={async () => { await logout(); location.assign("/"); }}>
            <LogOut size={17} /> Déconnexion
          </button>}
        </div>
      </div>
    </div>
  );
}
