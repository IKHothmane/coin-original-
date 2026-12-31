"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ChevronRight,
  UserRound,
  MapPin,
  Package,
  Settings,
  MessageCircle,
  Instagram,
  LogOut,
  Shield,
  HelpCircle,
  Bell,
  Truck,
} from "lucide-react";
import { Frame } from "./homepage";
import { useAuth } from "./auth-context";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSwitcher } from "./language-switcher";
import { api } from "@/lib/api";
import { getWhatsAppHref } from "@/lib/contact";
import type { Order } from "@/lib/orders/types";
import type { User } from "@/lib/auth/client";
export type Address = { street: string; city: string; postal: string };
type Account = {
  addresses: Address[];
  notifications: boolean;
  password: boolean;
  readAt: string;
};
const titles = {
  profile: "Profil",
  edit: "Modifier le profil",
  addresses: "Mes adresses",
  settings: "Paramètres",
  alerts: "Notifications",
  orders: "Mes commandes",
};
const states = {
  pending: "Nouvelle",
  waiting: "En attente",
  processing: "Confirmée",
  shipped: "En cours de livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};
type View = keyof typeof titles;
export function AccountPage({ view }: { view: View }) {
  const { user, loading } = useAuth();
  return (
    <Frame
      title={titles[view]}
      back={view === "profile" || view === "alerts" ? "/" : "/mon-compte"}
    >
      <div className="co-stack">
        {loading ? (
          "Chargement…"
        ) : user ? (
          <Details key={user.id} user={user} view={view} />
        ) : (
          <>
            <Link href="/suivi">Suivi de commande</Link>
            <Link href="/faq">Aide</Link>
          <div className="co-row">Thème<ThemeToggle/></div>
          <div className="co-row">Langue<LanguageSwitcher/></div>
          </>
        )}
      </div>
    </Frame>
  );
}
function Details({ user, view }: { user: User; view: View }) {
  const [data, set] = useState<Account>(),
    [orders, setOrders] = useState<Order[]>([]),
    [message, msg] = useState(""),
    [editing, edit] = useState(-1),
    [busy, wait] = useState(false);
  const { logout } = useAuth();
  const admin = user.role === "admin";
  const key = "coin-alerts-" + user.id;
  const [seen, mark] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || "{}");
    } catch {
      return {};
    }
  });
  function remember(o: Order, hide = false) {
    const next = { ...seen, [o.id]: (hide ? "hidden:" : "") + o.updatedAt };
    mark(next);
    localStorage.setItem(key, JSON.stringify(next));
  }
  const visible =
    view === "alerts"
      ? orders
          .filter((o) => seen[o.id] !== "hidden:" + o.updatedAt)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      : orders;
  useEffect(() => {
    let alive = true;
    async function load() {
      const account = await api<Account>("account");
      if (view === "orders" || view === "alerts") {
        const list = await api<{ orders: Order[] }>(
          view === "alerts" && admin ? "orders" : "orders/mine",
        );
        if (alive) setOrders(list.orders);
      }
      if (alive) set(account);
    }
    const refresh = () =>
      load().catch((e) => {
        if (alive) msg(e.message);
      });
    void refresh();
    const timer = view === "alerts" ? setInterval(refresh, 30000) : undefined;
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [view, admin]);
  if (!data) return <p role="status">{message || "Chargement…"}</p>;
  const addresses = data.addresses;
  async function save(body: Record<string, unknown>, done: () => void) {
    wait(true);
    msg("");
    try {
      await api("account", "POST", body);
      done();
    } catch (e) {
      msg((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function update(next: Address[]) {
    save({ action: "addresses", addresses: next, previous: addresses }, () => {
      set({ ...data!, addresses: next });
      edit(-1);
      msg("Adresses enregistrées");
    });
  }
  function address(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const next = [...addresses];
    next[editing < 0 ? next.length : editing] = Object.fromEntries(
      new FormData(form),
    ) as Address;
    update(next);
    form.reset();
  }
  const actions = [
    [UserRound, "Modifier le profil", "/mon-compte/modifier"],
    [MapPin, "Mes adresses", "/mon-compte/adresses"],
    [Package, "Mes commandes", "/mon-compte/commandes"],
    [Truck, "Suivi de commande", "/suivi"],
    [Bell, "Notifications", "/notifications"],
    [Instagram, "Instagram", "https://www.instagram.com/coinoriginal_"],
    [MessageCircle, "WhatsApp", getWhatsAppHref()],
    [Settings, "Paramètres", "/mon-compte/parametres"],
    [HelpCircle, "Aide", "/faq"],
  ] as const;
  return (
    <>
      {message && <p role="status">{message}</p>}
      {view === "profile" && (
        <>
          <div className="co-person">
            <UserRound />
            <div>
              <strong>{user.displayName}</strong>
              <p>{user.email}</p>
            </div>
          </div>
          {admin && (
            <Link href="/coin">
              <Shield />
              Administration
              <ChevronRight />
            </Link>
          )}
          {actions.filter(([, ,url])=>!admin || !["/mon-compte/modifier","/mon-compte/adresses","/mon-compte/commandes"].includes(url)).map(([Icon, label, url]) => (
            <Link key={url} href={url}>
              <Icon />
              {label}
              <ChevronRight />
            </Link>
          ))}
          <button
            onClick={async () => {
              await logout();
              location.assign("/");
            }}
          >
            <LogOut />
            Déconnexion
          </button>
        </>
      )}
      {view === "edit" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(
              {
                action: "profile",
                ...Object.fromEntries(new FormData(e.currentTarget)),
              },
              () => location.assign("/mon-compte"),
            );
          }}
        >
          <label>
            Nom complet
            <input
              name="name"
              defaultValue={user.displayName}
              required
              maxLength={100}
            />
          </label>
          <label>
            Téléphone
            <input
              type="tel"
              name="phone"
              defaultValue={user.phoneNumber}
              maxLength={30}
            />
          </label>
          <button disabled={busy} className="co-btn">
            Enregistrer
          </button>
        </form>
      )}
      {view === "addresses" && (
        <>
          {addresses.map((a, i) => (
            <div key={i}>
              <strong>
                {i === 0 ? "Adresse par défaut" : "Adresse " + (i + 1)}
              </strong>
              <p>
                {a.street}, {a.postal} {a.city}
              </p>
              <div className="co-row">
                <button onClick={() => edit(i)}>Modifier</button>
                {i > 0 && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      update([a, ...addresses.filter((x) => x !== a)])
                    }
                  >
                    Par défaut
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Supprimer cette adresse ?"))
                      update(addresses.filter((x) => x !== a));
                  }}
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
          <form key={editing} onSubmit={address}>
            <strong>
              {editing < 0 ? "Ajouter une adresse" : "Modifier l’adresse"}
            </strong>
            <label>
              Rue et numéro
              <input
                required
                maxLength={250}
                name="street"
                defaultValue={addresses[editing]?.street}
              />
            </label>
            <label>
              Ville
              <input
                required
                maxLength={100}
                name="city"
                defaultValue={addresses[editing]?.city}
              />
            </label>
            <label>
              Code postal
              <input
                name="postal"
                maxLength={20}
                defaultValue={addresses[editing]?.postal}
              />
            </label>
            <button disabled={busy} className="co-btn">
              Enregistrer
            </button>
            {editing >= 0 && (
              <button type="button" onClick={() => edit(-1)}>
                Annuler
              </button>
            )}
          </form>
        </>
      )}
      {view === "settings" && (
        <>
          <div className="co-row">
            Thème
            <ThemeToggle />
          </div>
          <div className="co-row">
            Langue
            <LanguageSwitcher />
          </div>
          <label className="co-row">
            Notifications
            <input
              type="checkbox"
              checked={data.notifications}
              disabled={busy}
              onChange={() =>
                save(
                  { action: "notifications", enabled: !data.notifications },
                  () => set({ ...data, notifications: !data.notifications }),
                )
              }
            />
          </label>
          <Link href="/politique-confidentialite">
            Politique de confidentialité
            <ChevronRight />
          </Link>
          <Link href="/mentions-legales">
            À propos
            <ChevronRight />
          </Link>
          {data.password &&
            (["password", "delete"] as const).map((action) =>
              action === "delete" && admin ? null : (
                <form
                  key={action}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (
                      action === "delete" &&
                      !confirm(
                        "Supprimer définitivement votre profil, vos adresses et vos favoris ? Les commandes sont conservées.",
                      )
                    )
                      return;
                    save(
                      {
                        action,
                        ...Object.fromEntries(new FormData(e.currentTarget)),
                      },
                      () => location.assign("/"),
                    );
                  }}
                >
                  <label>
                    Mot de passe actuel
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      name="current"
                    />
                  </label>
                  {action === "password" && (
                    <label>
                      Nouveau mot de passe
                      <input
                        required
                        minLength={8}
                        autoComplete="new-password"
                        type="password"
                        name="next"
                      />
                    </label>
                  )}
                  <button className="co-btn" disabled={busy}>
                    {action === "password"
                      ? "Changer le mot de passe"
                      : "Supprimer mon compte"}
                  </button>
                </form>
              ),
            )}
        </>
      )}
      {(view === "alerts" || view === "orders") &&
        (view === "alerts" && !data.notifications ? (
          <Link href="/mon-compte/parametres">
            Notifications désactivées · Paramètres
          </Link>
        ) : (
          <>
            {view === "alerts" && visible.length > 0 && (
              <button
                disabled={busy}
                onClick={() =>
                  save({ action: "read" }, () =>
                    set({ ...data, readAt: new Date().toISOString() }),
                  )
                }
              >
                Tout lire
              </button>
            )}
            {!visible.length && (
              <p>
                {view === "alerts" ? "Aucune notification" : "Aucune commande"}
              </p>
            )}
            {visible.map((o) => (
              <div className="co-alert" key={o.id}>
                <Link
                  onClick={() => {
                    if (view === "alerts") remember(o);
                  }}
                  href={"/suivi?id=" + encodeURIComponent(o.id)}
                >
                  <Package />
                  <div>
                    <strong>
                      {view === "alerts" &&
                      o.updatedAt > data.readAt &&
                      seen[o.id] !== o.updatedAt
                        ? "● "
                        : ""}
                      {states[o.status]} · {o.total} DH
                    </strong>
                    <p>
                      #{o.id.slice(0, 8)} ·{" "}
                      {new Date(o.updatedAt).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                  <ChevronRight />
                </Link>
                {view === "alerts" && (
                  <button
                    aria-label="Masquer la notification"
                    onClick={() => remember(o, true)}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </>
        ))}
    </>
  );
}
