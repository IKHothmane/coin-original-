"use client";

import { useEffect, useState } from "react";
import { Mail, MessageCircle, Phone, Search } from "lucide-react";
import { api } from "@/lib/api";
import type { Order } from "@/lib/orders/types";

type Account = { id: string; name: string; email: string; phone: string; created_at: number };
type Client = { id: string; name: string; email: string; phone: string; city: string; orders: number; total: number; last: number };

const money = (value: number) => `${value.toLocaleString("fr-FR")} DH`;

/** Même numéro écrit « 06… », « +212 6… » ou avec des espaces : un seul client. */
const phoneKey = (phone = "") => phone.replace(/[^0-9]/g, "").replace(/^(00)?212/, "0");

/** Les clients sont les acheteurs des commandes, complétés par les anciens comptes. */
function buildClients(orders: Order[], accounts: Account[]) {
  const clients = new Map<string, Client>();
  // Les commandes arrivent de la plus récente à la plus ancienne : la première donne le nom à jour.
  for (const { customer, status, total, createdAt, id } of orders) {
    const key = phoneKey(customer.phone) || id;
    const client = clients.get(key) ?? {
      id: key,
      name: customer.fullName,
      email: customer.email ?? "",
      phone: customer.phone,
      city: [customer.address, customer.city].filter(Boolean).join(" "),
      orders: 0,
      total: 0,
      last: new Date(createdAt).getTime(),
    };
    client.orders += 1;
    if (status !== "cancelled") client.total += total;
    clients.set(key, client);
  }
  for (const account of accounts) {
    const key = phoneKey(account.phone) || account.id;
    const client = clients.get(key);
    if (client) client.email ||= account.email;
    else clients.set(key, { ...account, id: key, city: "", orders: 0, total: 0, last: account.created_at });
  }
  return [...clients.values()].sort((a, b) => b.last - a.last);
}

const card = "border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--card-shadow)]";
const action =
  "flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--surface-soft)] text-sm font-semibold text-[var(--foreground)]";

export default function Clients() {
  const [clients, setClients] = useState<Client[]>();
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api<{ orders: Order[] }>("orders"), api<{ clients: Account[] }>("clients")])
      .then(([o, a]) => setClients(buildClients(o.orders, a.clients)))
      .catch((e) => setError(e.message));
  }, []);

  const list = clients?.filter((c) =>
    [c.name, c.email, c.phone, c.city].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="space-y-4 py-4">
      <div>
        <h1 className="text-xl font-bold text-[var(--foreground)] md:text-2xl">Mes clients</h1>
        <p className="text-sm text-[var(--muted)]">
          {clients ? `${clients.length} client(s)` : "Acheteurs de la boutique"}
        </p>
      </div>

      <div className="relative">
        <Search size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Rechercher un client"
          placeholder="Nom, téléphone ou ville"
          className={`${card} h-12 w-full pl-11 pr-3 text-base text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]`}
        />
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-600">{error}</p>
      ) : !list ? (
        <p className={`${card} rounded-2xl p-8 text-center text-sm text-[var(--muted)]`}>Chargement…</p>
      ) : !list.length ? (
        <p className={`${card} rounded-2xl p-8 text-center text-sm text-[var(--muted)]`}>{clients?.length ? "Aucun client trouvé." : "Aucun client pour le moment : ils apparaissent dès la première commande."}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const digits = c.phone?.replace(/[^0-9]/g, "") || "";
            const whatsapp = /^0[0-9]{9}$/.test(digits) ? "212" + digits.slice(1) : digits;
            return (
              <article key={c.id} className={`${card} flex flex-col gap-3 p-4 [overflow-wrap:anywhere]`}>
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-lg font-bold uppercase text-[var(--primary)]">
                    {(c.name || c.email || "?").charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[var(--foreground)]">{c.name || "Sans nom"}</h2>
                    <p className="text-xs text-[var(--muted)]">
                      {c.orders ? "Dernière commande le " : "Inscrit le "}
                      {new Date(c.last).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[var(--muted)]">
                  {c.phone ? <span className="block">{c.phone}</span> : null}
                  {c.city ? <span className="block">{c.city}</span> : null}
                  {c.email ? <span className="block">{c.email}</span> : null}
                </p>
                <div className="flex items-baseline justify-between gap-3 rounded-xl bg-[var(--surface-soft)] px-3 py-2">
                  <span className="text-sm">{c.orders} commande(s)</span>
                  <strong className="whitespace-nowrap text-[var(--price)]">{money(c.total)}</strong>
                </div>
                <div className="mt-auto flex gap-2">
                  {c.email ? (
                    <a href={"mailto:" + c.email} className={action}>
                      <Mail size={16} aria-hidden="true" />
                      E-mail
                    </a>
                  ) : null}
                  {digits ? (
                    <>
                      <a href={"tel:" + c.phone} className={action}>
                        <Phone size={16} aria-hidden="true" />
                        Appeler
                      </a>
                      <a href={"https://wa.me/" + whatsapp} target="_blank" rel="noopener noreferrer" className={action}>
                        <MessageCircle size={16} aria-hidden="true" />
                        WhatsApp
                      </a>
                    </>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
