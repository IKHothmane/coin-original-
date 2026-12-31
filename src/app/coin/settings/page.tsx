"use client";
import Link from "next/link";
import { Bell, UserRound, Settings, Store } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth-context";
import { enableAdminNotifications } from "@/lib/push";
import { api } from "@/lib/api";
export default function SettingsPage() {
  const { user } = useAuth();
  const [message, set] = useState("");
  async function enable() {
    try {
      await enableAdminNotifications();
      await api("account", "POST", { action: "notifications", enabled: true });
      set("Notifications activées sur cet appareil.");
    } catch (e) {
      set((e as Error).message);
    }
  }
  return (
    <div className="co-panel">
      <h1>Réglages</h1>
      <div className="co-stack">
        <div className="co-person">
          <UserRound />
          <div>
            <strong>{user?.displayName}</strong>
            <p>{user?.email}</p>
          </div>
        </div>
        <Link href="/mon-compte/parametres">
          <Settings />
          Préférences et sécurité
        </Link>
        <button onClick={enable}>
          <Bell />
          Activer les notifications de commandes
        </button>
        {message && <p role="status">{message}</p>}
        <Link href="/notifications">
          <Bell />
          Consulter les notifications
        </Link>
        <Link href="/">
          <Store />
          Voir la boutique
        </Link>
      </div>
    </div>
  );
}
