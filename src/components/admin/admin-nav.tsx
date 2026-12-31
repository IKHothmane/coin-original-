"use client";

import type { LucideIcon } from "lucide-react";
import {
  ChevronRight,
  Users,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";

export type AdminNavItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
};

export const adminNavItems: AdminNavItem[] = [
  { href: "/coin", label: "Tableau de bord", shortLabel: "Accueil", icon: LayoutDashboard },
  { href: "/coin/products", label: "Produits", shortLabel: "Produits", icon: Package },
  { href: "/coin/orders", label: "Commandes", shortLabel: "Commandes", icon: ShoppingCart },
  { href: "/coin/clients", label: "Clients", shortLabel: "Clients", icon: Users },
  { href: "/coin/settings", label: "Réglages", shortLabel: "Réglages", icon: Settings },
];

export function AdminNavLink({
  item,
  active,
  onClick,
}: {
  item: AdminNavItem;
  active: boolean;
  onClick?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`flex min-h-14 items-center gap-3 rounded-2xl px-2 text-[15px] font-semibold transition-colors ${
        active ? "bg-[var(--primary-soft)] text-[var(--primary)]" : "text-[var(--foreground)] hover:bg-[var(--surface-soft)]"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          active ? "bg-[var(--primary)] text-white" : "bg-[var(--surface-soft)] text-[var(--muted)]"
        }`}
      >
        <Icon size={18} aria-hidden="true" />
      </span>
      <span className="flex-1">{item.label}</span>
      <ChevronRight size={16} aria-hidden="true" className={active ? "" : "text-[var(--muted)]"} />
    </Link>
  );
}

export function AdminMobileDockLink({
  item,
  active,
}: {
  item: AdminNavItem;
  active: boolean;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-1 ${
        active ? "text-[#e30613]" : "text-[var(--muted)]"
      }`}
    >
      <Icon size={20} />
      <span className="font-mono text-[9px] uppercase tracking-[0.18em]">{item.shortLabel}</span>
    </Link>
  );
}
