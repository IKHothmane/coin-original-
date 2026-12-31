"use client";

import { useEffect, useState } from "react";
import { LogOut, Menu, Plus, Store, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminAccess } from "./admin-access";
import { OrderAlerts } from "./order-alerts";
import { useAdminInstall } from "./admin-install";
import { useAuth } from "@/components/auth-context";

import {
  adminNavItems,
  AdminNavLink,
  AdminMobileDockLink,
} from "./admin-nav";

const pages: Record<string, string> = {
  "/coin/clients": "Liste des clients",
  "/coin": "Tableau de bord",
  "/coin/products": "Produits",
  "/coin/products/new": "Nouveau produit",
  "/coin/products/edit": "Édition produit",
  "/coin/orders": "Commandes",
  "/coin/settings": "Réglages",
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const pageTitle = pages[pathname] ?? "Admin";
  const install = useAdminInstall();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { loading, isAdmin, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    location.replace("/coin");
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenuOpen]);

  const activeItem =
    adminNavItems.find((item) => pathname === item.href || (item.href !== "/coin" && pathname.startsWith(`${item.href}/`))) ??
    adminNavItems[0];

  if (!loading && !isAdmin) return <>{install.instructions}<AdminAccess installButton={install.button} /></>;
  if (loading || !isAdmin) {
    return <div className="min-h-screen bg-[var(--surface)]" />;
  }

  return (
    <div className="co-admin min-h-screen overflow-x-hidden bg-[var(--surface)] font-[var(--font-body)] text-[var(--foreground)]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgba(227,6,19,0.14),transparent_22%),radial-gradient(circle_at_bottom_left,rgba(255,181,158,0.08),transparent_28%),linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:auto,auto,36px_36px,36px_36px] opacity-50" />
      {install.instructions}
      <header className="fixed left-0 right-0 top-0 z-40 mx-auto max-w-[1100px] flex h-16 items-center justify-between border-b border-[var(--border-soft)] bg-[var(--surface)]/95 px-4 backdrop-blur">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Ouvrir le menu admin"
        >
          <Menu size={24} className="text-[var(--primary-strong)]" />
        </button>
        <div className="font-[var(--font-display)] text-xl uppercase tracking-tight text-[var(--foreground)]">
          {pageTitle}
        </div>
        <div className="flex items-center gap-4">
          <OrderAlerts />
        </div>
      </header>

      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 mx-auto max-w-[1100px]">
          <button
            type="button"
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            aria-label="Fermer le menu admin"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu admin"
            className="absolute left-0 top-0 flex h-full w-[84%] max-w-[320px] flex-col rounded-r-3xl bg-[var(--surface)] shadow-2xl motion-safe:animate-[co-drawer_.22s_ease-out]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-soft)] p-4">
              <Image src="/bloc212-mark.png" alt="" width={44} height={44} className="rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-extrabold leading-tight text-[var(--foreground)]">
                  BLOC<span className="text-[var(--primary)]">212</span>
                </p>
                <p className="text-xs text-[var(--muted)]">Gestion de la boutique</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                autoFocus
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-soft)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-1 flex-col overflow-y-auto p-3">
              <nav className="space-y-1" aria-label="Menu admin">
                {adminNavItems.map((item) => (
                  <AdminNavLink
                    key={item.label}
                    item={item}
                    active={item.href === activeItem.href}
                    onClick={() => setMobileMenuOpen(false)}
                  />
                ))}
              </nav>

              <div className="mt-auto space-y-2 pt-4">
                {install.button}
                <Link
                  href="/coin/products/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] text-sm font-bold !text-white"
                >
                  <Plus size={18} aria-hidden="true" /> Nouveau produit
                </Link>
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--surface-soft)] text-sm font-semibold text-[var(--foreground)]"
                >
                  <Store size={17} aria-hidden="true" /> Voir la boutique
                </Link>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); void handleLogout(); }}
                  className="flex h-11 w-full items-center justify-center gap-2 text-sm font-semibold text-[var(--muted)] hover:text-red-600"
                >
                  <LogOut size={17} aria-hidden="true" /> Déconnexion
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}

      <main className="relative mx-auto min-h-screen max-w-[1100px] px-3 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-16">
        {(pathname === "/coin" || pathname === "/coin/settings") && (
          <section className="mt-3" aria-label="Installation de l’application">{install.button}</section>
        )}
        {children}
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[1100px] flex h-[calc(4rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] items-center justify-around border-t border-[var(--border-soft)] bg-[var(--surface)]/95 backdrop-blur">
        {adminNavItems.map((item) => (
          <AdminMobileDockLink
            key={item.label}
            item={item}
            active={item.href === activeItem.href}
          />
        ))}
      </div>
    </div>
  );
}
