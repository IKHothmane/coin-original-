"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Package, Plus, ShoppingCart, TrendingUp, Users } from "lucide-react";
import { api } from "@/lib/api";
import { DashboardCharts } from "@/components/admin/dashboard-charts";
import type { Order, OrderStatus } from "@/lib/orders/types";

type Stats = { sales: number; orders: number; clients: number; products: number };

const statuses: Record<OrderStatus, { label: string; tone: string }> = {
  pending: { label: "Nouvelle", tone: "bg-sky-500/15 text-sky-700" },
  waiting: { label: "En attente", tone: "bg-amber-500/15 text-amber-700" },
  processing: { label: "Confirmée", tone: "bg-violet-500/15 text-violet-700" },
  shipped: { label: "En cours de livraison", tone: "bg-cyan-500/15 text-cyan-800" },
  delivered: { label: "Livrée", tone: "bg-emerald-500/10 text-emerald-600" },
  cancelled: { label: "Annulée", tone: "bg-red-500/10 text-red-600" },
};

const card = "border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--card-shadow)]";
const money = (value: number) => `${value.toLocaleString("fr-FR")} DH`;

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api<Stats>("dashboard"), api<{ orders: Order[] }>("orders")])
      .then(([s, o]) => {
        setStats(s);
        setOrders(o.orders);
      })
      .catch((e) => setError(e.message));
  }, []);

  const pending = orders.filter((order) => order.status === "pending").length;
  const tiles = stats
    ? [
        { label: "Ventes livrées", value: money(stats.sales), icon: TrendingUp, href: "/coin/orders", tone: "bg-emerald-500/10 text-emerald-600" },
        { label: "Commandes", value: stats.orders, icon: ShoppingCart, href: "/coin/orders", tone: "bg-[var(--primary-soft)] text-[var(--primary)]" },
        { label: "Produits visibles", value: stats.products, icon: Package, href: "/coin/products", tone: "bg-blue-500/10 text-blue-600" },
        { label: "Clients", value: stats.clients, icon: Users, href: "/coin/clients", tone: "bg-amber-500/15 text-amber-700" },
      ]
    : [];

  return (
    <div className="space-y-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--foreground)] md:text-2xl">Tableau de bord</h1>
          <p className="text-sm text-[var(--muted)]">Aperçu de la boutique</p>
        </div>
        <Link
          href="/coin/products/new"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold !text-white"
        >
          <Plus size={18} aria-hidden="true" />
          Produit
        </Link>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-600">{error}</p>
      ) : !stats ? (
        <p className={`${card} rounded-2xl p-8 text-center text-sm text-[var(--muted)]`}>Chargement…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {tiles.map(({ label, value, icon: Icon, href, tone }) => (
              <Link key={label} href={href} className={`${card} rounded-2xl p-4 transition-colors hover:border-[var(--primary)]`}>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <p className="mt-3 text-xl font-bold leading-tight text-[var(--foreground)]">{value}</p>
                <p className="text-xs text-[var(--muted)]">{label}</p>
              </Link>
            ))}
          </div>

          {pending ? (
            <Link
              href="/coin/orders"
              className="flex items-center justify-between gap-3 rounded-2xl bg-amber-500/15 p-4 text-sm font-semibold !text-amber-700"
            >
              {pending} nouvelle(s) commande(s) à confirmer
              <ChevronRight size={18} aria-hidden="true" />
            </Link>
          ) : null}

          <DashboardCharts orders={orders} />

          <section className={`${card} rounded-2xl p-4`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[var(--foreground)]">Dernières commandes</h2>
              <Link href="/coin/orders" className="text-sm font-semibold !text-[var(--primary)]">
                Tout voir
              </Link>
            </div>
            {!orders.length ? (
              <p className="py-6 text-center text-sm text-[var(--muted)]">Aucune commande pour le moment.</p>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--border-soft)]">
                {orders.slice(0, 6).map((order) => (
                  <li key={order.id}>
                    <Link href={"/coin/orders?ref=" + encodeURIComponent(order.id)} className="flex items-center justify-between gap-3 py-3">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-[var(--foreground)]">
                          {order.customer.fullName}
                        </span>
                        <span className="block truncate text-xs text-[var(--muted)]">{order.customer.city}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-bold text-[var(--price)]">{money(order.total)}</span>
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${statuses[order.status].tone}`}>
                          {statuses[order.status].label}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
