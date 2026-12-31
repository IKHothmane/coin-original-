"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, Check, ChevronDown, Clock, Sparkles, ImageOff, MapPin, MessageCircle, Package, Phone, RefreshCw, RotateCcw, Search, Truck, XCircle } from "lucide-react";
import { useOrders, updateOrderStatus, refreshOrders } from "@/lib/orders/store";
import type { Order, OrderStatus } from "@/lib/orders/types";

type StatusInfo = {
  label: string;
  /** Libellé court sous la barre d'étapes. */
  short?: string;
  /** Pastille claire : badge et compteurs. */
  tone: string;
  /** Couleur pleine : étape atteinte, filtre actif, bouton suivant. */
  solid: string;
  accent: string;
  icon: typeof Clock;
  next?: { status: OrderStatus; label: string };
};

const statuses: Record<OrderStatus, StatusInfo> = {
  pending: { label: "Nouvelle", tone: "bg-sky-500/15 text-sky-700", solid: "bg-sky-600 text-white", accent: "border-t-sky-600", icon: Sparkles, next: { status: "processing", label: "Confirmer" } },
  waiting: { label: "En attente", tone: "bg-amber-500/15 text-amber-700", solid: "bg-amber-500 text-white", accent: "border-t-amber-500", icon: Clock, next: { status: "processing", label: "Confirmer" } },
  processing: { label: "Confirmée", tone: "bg-violet-500/15 text-violet-700", solid: "bg-violet-600 text-white", accent: "border-t-violet-600", icon: BadgeCheck, next: { status: "shipped", label: "Mettre en livraison" } },
  shipped: { label: "En cours de livraison", short: "En livraison", tone: "bg-cyan-500/15 text-cyan-800", solid: "bg-cyan-700 text-white", accent: "border-t-cyan-700", icon: Truck, next: { status: "delivered", label: "Marquer livrée" } },
  delivered: { label: "Livrée", tone: "bg-emerald-500/15 text-emerald-700", solid: "bg-emerald-600 text-white", accent: "border-t-emerald-600", icon: Package },
  cancelled: { label: "Annulée", tone: "bg-red-500/15 text-red-700", solid: "bg-red-600 text-white", accent: "border-t-red-600", icon: XCircle },
};
const statusIds = Object.keys(statuses) as OrderStatus[];
const flow = ["pending", "waiting", "processing", "shipped", "delivered"] as const;

const card = "border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--card-shadow)]";
const softButton =
  "flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--surface-soft)] text-sm font-semibold text-[var(--foreground)]";

const money = (value: number) => `${value.toLocaleString("fr-FR")} DH`;

function formatRelativeTime(dateString: string) {
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (minutes < 1440) return `Il y a ${Math.floor(minutes / 60)} h`;
  const days = Math.floor(minutes / 1440);
  return days === 1 ? "Hier" : `Il y a ${days} j`;
}

function OrderCard({ order }: { order: Order }) {
  const [busy, setBusy] = useState(false);
  const digits = order.customer.phone?.replace(/[^0-9]/g, "") || "";
  const whatsapp = /^0[0-9]{9}$/.test(digits) ? "212" + digits.slice(1) : digits;
  const status = statuses[order.status];
  const StatusIcon = status.icon;
  const location = [order.customer.address, order.customer.city].filter(Boolean).join(" ");

  const step = flow.indexOf(order.status as (typeof flow)[number]);

  const change = async (next: OrderStatus) => {
    if (next === order.status) return;
    if (next === "cancelled" && !window.confirm(`Annuler la commande de ${order.customer.fullName} ?`)) return;
    // Revenir en arrière est presque toujours une erreur de clic : on demande.
    const back = step >= 0 && next !== "cancelled" && flow.indexOf(next as (typeof flow)[number]) < step;
    if (back && !window.confirm(`Revenir au statut « ${statuses[next].label} » ?`)) return;
    setBusy(true);
    await updateOrderStatus(order.id, next);
    setBusy(false);
  };

  return (
    <article className={`${card} flex flex-col gap-3 border-t-4 p-4 [overflow-wrap:anywhere] ${status.accent}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[var(--foreground)]">{order.customer.fullName}</h2>
          <p className="text-xs text-[var(--muted)]">
            #{order.id.slice(0, 8)} · {formatRelativeTime(order.createdAt)}
          </p>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${status.tone}`}>
          <StatusIcon size={13} aria-hidden="true" />
          {status.label}
        </span>
      </div>

      <ul className="space-y-2">
        {order.items.map((item, index) => (
          <li key={index} className="flex items-center gap-3 rounded-xl bg-[var(--surface-soft)] p-2">
            {item.image ? (
              <a
                href={`/produit?slug=${encodeURIComponent(item.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0"
                aria-label={`Voir le produit ${item.name}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt="" loading="lazy" className="h-16 w-16 rounded-lg bg-white object-cover" />
              </a>
            ) : (
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--muted)]">
                <ImageOff size={18} aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--foreground)]">{item.name}</p>
              <p className="text-xs text-[var(--muted)]">
                {item.size ? `Taille ${item.size} · ` : ""}Qté {item.quantity}
              </p>
            </div>
            <strong className="whitespace-nowrap text-sm">{money(item.price * item.quantity)}</strong>
          </li>
        ))}
      </ul>

      <p className="flex items-start gap-2 text-sm text-[var(--foreground)]">
        <MapPin size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--muted)]" />
        {location}
      </p>

      <div className="flex items-end justify-between gap-3">
        <p className="text-xs text-[var(--muted)]">
          {order.items.reduce((sum, item) => sum + item.quantity, 0)} article(s) · paiement à la livraison
        </p>
        <p className="whitespace-nowrap text-xl font-bold text-[var(--price)]">{money(order.total)}</p>
      </div>

      {digits ? (
        <div className="flex gap-2">
          <a href={"tel:" + order.customer.phone} className={softButton}>
            <Phone size={16} aria-hidden="true" />
            {order.customer.phone}
          </a>
          <a href={"https://wa.me/" + whatsapp} target="_blank" rel="noopener noreferrer" className={softButton}>
            <MessageCircle size={16} aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      ) : null}

      <details className="group rounded-xl border border-[var(--border-soft)] px-3 text-sm">
        <summary className="flex h-11 cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
          Détails de la commande
          <ChevronDown size={16} aria-hidden="true" className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-2 border-t border-[var(--border-soft)] py-3">
          <p className="text-xs text-[var(--muted)]">
            Passée le {new Date(order.createdAt).toLocaleString("fr-FR")}
          </p>
          {order.customer.email ? <p className="text-xs text-[var(--muted)]">{order.customer.email}</p> : null}
          {order.customer.notes ? <p>Note : {order.customer.notes}</p> : null}
        </div>
      </details>

      <div className="mt-auto space-y-3 border-t border-[var(--border-soft)] pt-3">
        {order.status === "cancelled" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void change("pending")}
            className={`${softButton} w-full disabled:opacity-60`}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Réactiver la commande
          </button>
        ) : (
          <>
            <div className="flex" role="group" aria-label={`Statut de la commande de ${order.customer.fullName}`}>
              {flow.map((id, index) => {
                const info = statuses[id];
                const reached = index <= step;
                const Icon = index < step ? Check : info.icon;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={busy}
                    onClick={() => void change(id)}
                    aria-pressed={index === step}
                    className="relative flex flex-1 flex-col items-center gap-1 disabled:opacity-60"
                  >
                    {index > 0 ? (
                      <span
                        aria-hidden="true"
                        className={`absolute right-1/2 top-[17px] h-0.5 w-full ${reached ? "bg-emerald-500" : "bg-[var(--border-soft)]"}`}
                      />
                    ) : null}
                    <span
                      className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full ${
                        index < step
                          ? "bg-emerald-600 text-white"
                          : index === step
                            ? info.solid
                            : "bg-[var(--surface-soft)] text-[var(--muted)]"
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <span className={`text-center text-[10px] leading-tight sm:text-[11px] ${index === step ? "font-bold text-[var(--foreground)]" : "text-[var(--muted)]"}`}>
                      {info.short ?? info.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              {status.next ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void change(status.next!.status)}
                  className={`h-11 flex-[1.4] rounded-xl text-sm font-semibold disabled:opacity-60 ${statuses[status.next.status].solid}`}
                >
                  {busy ? "Mise à jour..." : status.next.label}
                </button>
              ) : null}
              {order.status === "pending" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void change("waiting")}
                  className="h-11 flex-1 whitespace-nowrap rounded-xl border border-amber-500/40 px-2 text-sm font-semibold text-amber-700 disabled:opacity-60"
                >
                  En attente
                </button>
              ) : null}
              <button
                type="button"
                disabled={busy}
                onClick={() => void change("cancelled")}
                className="h-11 flex-1 rounded-xl border border-red-500/30 text-sm font-semibold text-red-600 disabled:opacity-60"
              >
                Annuler
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

export default function AdminOrdersRoute() {
  return (
    <Suspense fallback={null}>
      <AdminOrdersPage />
    </Suspense>
  );
}

function AdminOrdersPage() {
  const orders = useOrders();
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  // Depuis le tableau de bord, ?ref= ouvre directement la commande cliquée.
  const [query, setQuery] = useState(useSearchParams().get("ref") ?? "");

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) void refreshOrders();
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    return orders.filter(
      (order) =>
        (filter === "all" || order.status === filter) &&
        (!text ||
          [order.id, order.customer.fullName, order.customer.city, order.customer.phone || "", String(order.total)].some(
            (value) => value.toLowerCase().includes(text),
          )),
    );
  }, [orders, filter, query]);

  const count = (status: OrderStatus) => orders.filter((order) => order.status === status).length;
  const delivered = orders.filter((order) => order.status === "delivered").reduce((sum, order) => sum + order.total, 0);

  const stats = [
    { label: "Commandes", value: orders.length, icon: Package, tone: "bg-[var(--primary-soft)] text-[var(--primary)]" },
    { label: "Nouvelles", value: count("pending"), icon: Sparkles, tone: "bg-sky-500/15 text-sky-700" },
    { label: "En livraison", value: count("shipped"), icon: Truck, tone: "bg-cyan-500/15 text-cyan-800" },
    { label: "Encaissé (livrées)", value: money(delivered), icon: BadgeCheck, tone: "bg-emerald-500/10 text-emerald-600" },
  ];

  return (
    <div className="space-y-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--foreground)] md:text-2xl">Mes commandes</h1>
          <p className="text-sm text-[var(--muted)]">Actualisées toutes les 30 secondes</p>
        </div>
        <button
          type="button"
          onClick={() => void refreshOrders()}
          className={`${card} flex h-11 shrink-0 items-center gap-2 px-4 text-sm font-semibold`}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <article key={label} className={`${card} flex items-center gap-3 p-3`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-bold leading-tight">{value}</p>
              <p className="text-xs text-[var(--muted)]">{label}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="relative">
        <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nom, téléphone, ville, référence"
          aria-label="Rechercher une commande"
          className={`${card} h-12 w-full pl-11 pr-3 text-base text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]`}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrer les commandes">
        {(["all", ...statusIds] as const).map((id) => {
          const active = filter === id;
          const Icon = id === "all" ? Package : statuses[id].icon;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              aria-pressed={active}
              className={`flex h-10 shrink-0 items-center gap-2 rounded-full pl-3 pr-2 text-sm font-semibold ${
                active
                  ? id === "all" ? "bg-[var(--primary)] text-white" : statuses[id].solid
                  : "border border-[var(--border-soft)] bg-[var(--surface)] text-[var(--foreground)]"
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              {id === "all" ? "Toutes" : statuses[id].label}
              <span
                className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs ${
                  active ? "bg-white/25" : id === "all" ? "bg-[var(--surface-soft)]" : statuses[id].tone
                }`}
              >
                {id === "all" ? orders.length : count(id)}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className={`${card} rounded-2xl p-8 text-center text-sm text-[var(--muted)]`}>
          {orders.length ? "Aucune commande ne correspond." : "Aucune commande pour le moment."}
        </p>
      ) : (
        <div className="grid items-start gap-3 md:grid-cols-2">
          {visible.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
