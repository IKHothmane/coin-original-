"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { onAuthChange, logoutUser, type User } from "@/lib/auth/client";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isAdmin: false,
  logout: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const mounted = useMounted();

  useEffect(
    () =>
      onAuthChange((sessionUser) => {
        setUser(sessionUser);
        setLoading(false);
      }),
    [],
  );

  // During SSR/hydration, always return null user to avoid hydration mismatch
  const safeUser = mounted ? user : null;
  const safeLoading = mounted ? loading : true;

  // Indicatif seulement : le serveur reverifie le role a chaque requete.
  const isAdmin = safeUser?.role === "admin";

  const logout = async () => {
    await logoutUser();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user: safeUser, loading: safeLoading, isAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
