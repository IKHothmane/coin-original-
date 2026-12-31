"use client";

import { useState } from "react";
import { BadgeCheck, Clock, Package, Sparkles, Truck, XCircle } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/orders/types";

const card = "rounded-2xl border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]";
const money = (value: number) => `${value.toLocaleString("fr-FR")} DH`;
const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
const shortDate = (date: Date) => date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

const statusRows: Array<{ id: OrderStatus; label: string; color: string; icon: typeof Clock }> = [
  { id: "pending", label: "Nouvelle", color: "bg-sky-600", icon: Sparkles },
  { id: "waiting", label: "En attente", color: "bg-amber-500", icon: Clock },
  { id: "processing", label: "Confirmée", color: "bg-violet-600", icon: BadgeCheck },
  { id: "shipped", label: "En cours de livraison", color: "bg-cyan-700", icon: Truck },
  { id: "delivered", label: "Livrée", color: "bg-emerald-600", icon: Package },
  { id: "cancelled", label: "Annulée", color: "bg-red-600", icon: XCircle },
];

/** Graduation haute « ronde » : 1, 2 ou 5 × une puissance de dix. */
function niceMax(value: number) {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 10].map((n) => n * power).find((n) => n >= value)!;
}

function Choice<T extends string | number>({ label, options, value, onChange }: {
  label: string;
  options: Array<[T, string]>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-[var(--surface-soft)] p-1">
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className={`h-8 rounded-full px-3 text-xs font-bold ${value === id ? "bg-[var(--surface)] shadow-sm" : "text-[var(--muted)]"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function SalesChart({ orders }: { orders: Order[] }) {
  const [days, setDays] = useState<number>(7);
  const [metric, setMetric] = useState<"amount" | "count">("amount");
  const [active, setActive] = useState<number | null>(null);
  const [today] = useState(() => new Date());

  const points = Array.from({ length: days }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - index));
    return { date, amount: 0, count: 0 };
  });
  const byDay = new Map(points.map((point) => [dayKey(point.date), point]));
  for (const order of orders) {
    const point = byDay.get(dayKey(new Date(order.createdAt)));
    if (!point || order.status === "cancelled") continue;
    point.amount += order.total;
    point.count += 1;
  }
  const amount = points.reduce((sum, point) => sum + point.amount, 0);
  const count = points.reduce((sum, point) => sum + point.count, 0);
  const max = niceMax(Math.max(...points.map((point) => point[metric])));
  const format = (value: number) => (metric === "amount" ? money(value) : `${value} commande(s)`);
  const shown = active === null ? null : points[active];

  return (
    <section className={`${card} lg:col-span-3`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{metric === "amount" ? "Montant commandé" : "Commandes"}</h2>
          <p className="text-2xl font-extrabold">{metric === "amount" ? money(amount) : count}</p>
          <p className="text-xs text-[var(--muted)]">
            {days} derniers jours · hors annulées
            {count ? ` · panier moyen ${money(Math.round(amount / count))}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Choice label="Mesure" value={metric} onChange={setMetric} options={[["amount", "DH"], ["count", "Nombre"]]} />
          <Choice label="Période" value={days} onChange={(value) => { setDays(value); setActive(null); }} options={[[7, "7 j"], [30, "30 j"], [90, "90 j"]]} />
        </div>
      </div>

      <div className="mt-6 flex gap-2">
        <div aria-hidden="true" className="flex h-44 w-9 flex-col justify-between text-right text-[11px] leading-none text-[var(--muted)]">
          <span>{compact.format(max)}</span>
          <span>{compact.format(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="relative h-44 min-w-0 flex-1" onMouseLeave={() => setActive(null)}>
          {[0, 50, 100].map((top) => (
            <span key={top} aria-hidden="true" className="absolute inset-x-0 h-px bg-[var(--border-soft)]" style={{ top: `${top}%` }} />
          ))}
          <div className="relative flex h-full items-stretch gap-[2px]">
            {points.map((point, index) => (
              <button
                key={dayKey(point.date)}
                type="button"
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(index)}
                aria-label={`${shortDate(point.date)} : ${format(point[metric])}`}
                className={`flex min-w-0 flex-1 items-end justify-center !p-0 ${active === index ? "bg-[var(--surface-soft)]" : ""}`}
              >
                <span
                  className="block w-full max-w-6 rounded-t-[4px] bg-[var(--primary)]"
                  style={{ height: point[metric] ? `max(3px, ${(point[metric] / max) * 100}%)` : 0 }}
                />
              </button>
            ))}
          </div>
          {shown ? (
            <div
              role="status"
              className="pointer-events-none absolute -top-5 whitespace-nowrap rounded-lg bg-[var(--foreground)] px-2.5 py-1.5 text-xs text-[var(--background)] shadow-lg"
              style={{ left: `${((active! + 0.5) / days) * 100}%`, transform: `translateX(-${((active! + 0.5) / days) * 100}%)` }}
            >
              <strong>{format(shown[metric])}</strong> · {shortDate(shown.date)}
            </div>
          ) : null}
        </div>
      </div>
      <div aria-hidden="true" className="ml-11 mt-1.5 flex justify-between text-[11px] text-[var(--muted)]">
        <span>{shortDate(points[0].date)}</span>
        <span>{shortDate(points[Math.floor((days - 1) / 2)].date)}</span>
        <span>Aujourd’hui</span>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-bold text-[var(--muted)]">Voir les chiffres</summary>
        <div className="mt-2 max-h-48 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[var(--muted)]"><th className="py-1 font-medium">Jour</th><th className="font-medium">Commandes</th><th className="text-right font-medium">Montant</th></tr>
            </thead>
            <tbody>
              {points.filter((point) => point.count).map((point) => (
                <tr key={dayKey(point.date)} className="border-t border-[var(--border-soft)]">
                  <td className="py-1">{shortDate(point.date)}</td><td>{point.count}</td><td className="text-right">{money(point.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {count ? null : <p className="py-2 text-[var(--muted)]">Aucune commande sur cette période.</p>}
        </div>
      </details>
    </section>
  );
}

type Row = { key: string; label: string; value: number; color?: string; icon?: typeof Clock; image?: string };

/** Barres horizontales : libellé et valeur toujours écrits, la couleur ne porte rien seule. */
function Bars({ title, note, rows, empty }: { title: string; note: string; rows: Row[]; empty: string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className={card}>
      <h2 className="text-base font-bold">{title}</h2>
      <p className="text-xs text-[var(--muted)]">{note}</p>
      {rows.length ? (
        <ul className="mt-3 space-y-3">
          {rows.map(({ key, label, value, color = "bg-[var(--primary)]", icon: Icon, image }) => (
            <li key={key} className="flex items-center gap-3">
              {image !== undefined ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image || "/bloc212-mark.png"} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-white object-cover" />
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-1.5">
                    {Icon ? <Icon size={14} aria-hidden="true" className="shrink-0 text-[var(--muted)]" /> : null}
                    <span className="truncate">{label}</span>
                  </span>
                  <strong className="tabular-nums">{value}</strong>
                </div>
                <div className="mt-1 h-2 rounded-r-[4px] bg-[var(--surface-soft)]">
                  <div className={`h-full rounded-r-[4px] ${color}`} style={{ width: `${(value / max) * 100}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-[var(--muted)]">{empty}</p>
      )}
    </section>
  );
}

export function DashboardCharts({ orders }: { orders: Order[] }) {
  const products = new Map<string, Row>();
  const sizes = new Map<string, Row>();
  for (const order of orders) {
    if (order.status === "cancelled") continue;
    for (const item of order.items) {
      const product = products.get(item.slug) ?? { key: item.slug, label: item.name, value: 0, image: item.image };
      product.value += item.quantity;
      products.set(item.slug, product);
      if (!item.size) continue;
      const size = sizes.get(item.size) ?? { key: item.size, label: `Taille ${item.size}`, value: 0 };
      size.value += item.quantity;
      sizes.set(item.size, size);
    }
  }
  const top = (map: Map<string, Row>) => [...map.values()].sort((a, b) => b.value - a.value).slice(0, 5);
  const statuses = statusRows.map(({ id, label, color, icon }) => ({
    key: id,
    label,
    color,
    icon,
    value: orders.filter((order) => order.status === id).length,
  }));

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <SalesChart orders={orders} />
      <Bars title="Statut des commandes" note={`${orders.length} commande(s) au total`} rows={orders.length ? statuses : []} empty="Aucune commande pour le moment." />
      <Bars title="Produits les plus commandés" note="Quantités, hors annulées" rows={top(products)} empty="Aucune vente pour le moment." />
      <Bars title="Tailles les plus commandées" note="Utile pour le stock" rows={top(sizes)} empty="Aucune taille commandée." />
    </div>
  );
}
