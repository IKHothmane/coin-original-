"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/auth-context";
import { api } from "@/lib/api";
import type { CatalogProduct } from "@/components/catalog-data";

const FAVORITES_STORAGE_KEY = "coin-original-favorites";
const EMPTY_FAVORITES: string[] = [];

function readFavoritesFromStorage(): string[] {
  if (typeof window === "undefined" || !window.localStorage) return [];

  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed)) {
        return parsed.filter((slug) => typeof slug === "string" && slug.length > 0);
      }
    }
  } catch {
    // Ignore invalid storage data
  }

  return [];
}

function writeFavoritesToStorage(slugs: string[]) {
  if (typeof window === "undefined" || !window.localStorage) return;

  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Ignore storage errors
  }
}

type FavoritesStore = {
  subscribe: (callback: () => void) => () => void;
  getSnapshot: () => string[];
  getServerSnapshot: () => string[];
  hydrate: () => void;
  setSlugs: (updater: (current: string[]) => string[]) => void;
};

function createFavoritesStore(): FavoritesStore {
  let slugs: string[] = [];
  const listeners = new Set<() => void>();
  let hydrated = false;

  return {
    subscribe(callback) {
      listeners.add(callback);
      return () => {
        listeners.delete(callback);
      };
    },
    getSnapshot() {
      return slugs;
    },
    getServerSnapshot() {
      return EMPTY_FAVORITES;
    },
    hydrate() {
      if (hydrated) return;
      hydrated = true;
      slugs = readFavoritesFromStorage();
      listeners.forEach((callback) => callback());
    },
    setSlugs(updater) {
      slugs = updater(slugs);
      hydrated = true;
      writeFavoritesToStorage(slugs);
      listeners.forEach((callback) => callback());
    },
  };
}

const favoritesStore = createFavoritesStore();

type FavoritesContextValue = {
  slugs: string[];
  isReady: boolean;
  isFavorite: (slug: string) => boolean;
  addFavorite: (slug: string, product?: CatalogProduct) => void;
  removeFavorite: (slug: string) => void;
  toggleFavorite: (slug: string, product?: CatalogProduct) => void;
  clearFavorites: () => void;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function useIsReady() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user: session } = useAuth();
  const user = session?.role === "customer" ? session : null;
  const localSlugs = useSyncExternalStore(
    favoritesStore.subscribe,
    favoritesStore.getSnapshot,
    favoritesStore.getServerSnapshot,
  );
  const isReady = useIsReady();
  const [remoteSlugs, setRemoteSlugs] = useState<string[]>([]);
  const [remoteReady, setRemoteReady] = useState(false);

  useEffect(() => {
    favoritesStore.hydrate();
  }, []);

  useEffect(() => {
    setRemoteSlugs([]);
    setRemoteReady(false);
    if (!user) return;

    let cancelled = false;

    async function load() {
      // Les favoris ajoutes avant la connexion rejoignent le compte.
      const localFavorites = favoritesStore.getSnapshot();
      if (localFavorites.length) {
        await api("favorites", "POST", { slugs: localFavorites });
        favoritesStore.setSlugs(() => []);
      }
      const { slugs } = await api<{ slugs: string[] }>("favorites");
      if (!cancelled) setRemoteSlugs(slugs);
    }

    load()
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setRemoteReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const setSlugs = useCallback((updater: (current: string[]) => string[]) => {
    favoritesStore.setSlugs(updater);
  }, []);

  const activeSlugs = user ? remoteSlugs : localSlugs;
  const activeReady = Boolean(isReady && (!user || remoteReady));

  const isFavorite = useCallback(
    (slug: string) => activeSlugs.includes(slug),
    [activeSlugs],
  );

  const writeFavorite = useCallback(
    (slug: string) => {
      if (!user || !slug) return;
      api("favorites", "POST", { slugs: [slug] }).catch(() => {});
    },
    [user],
  );

  const deleteFavorite = useCallback(
    (slug: string) => {
      if (!user || !slug) return;
      api(`favorites/${encodeURIComponent(slug)}`, "DELETE").catch(() => {});
    },
    [user],
  );

  const addFavorite = useCallback(
    (slug: string) => {
      if (!slug) return;
      if (user) {
        setRemoteSlugs((current) => (current.includes(slug) ? current : [...current, slug]));
        writeFavorite(slug);
        return;
      }
      setSlugs((current) => (current.includes(slug) ? current : [...current, slug]));
    },
    [setSlugs, user, writeFavorite],
  );

  const removeFavorite = useCallback(
    (slug: string) => {
      if (user) {
        setRemoteSlugs((current) => current.filter((s) => s !== slug));
        deleteFavorite(slug);
        return;
      }
      setSlugs((current) => current.filter((s) => s !== slug));
    },
    [setSlugs, user, deleteFavorite],
  );

  const toggleFavorite = useCallback(
    (slug: string) => {
      if (!slug) return;
      if (user) {
        setRemoteSlugs((current) => {
          if (current.includes(slug)) {
            deleteFavorite(slug);
            return current.filter((s) => s !== slug);
          }
          writeFavorite(slug);
          return [...current, slug];
        });
        return;
      }
      setSlugs((current) => (current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug]));
    },
    [setSlugs, user, writeFavorite, deleteFavorite],
  );

  const clearFavorites = useCallback(() => {
    if (user) {
      api("favorites", "DELETE").catch(() => {});
      setRemoteSlugs([]);
      return;
    }
    setSlugs(() => []);
  }, [setSlugs, user]);

  const value = useMemo(
    () => ({
      slugs: activeSlugs,
      isReady: activeReady,
      isFavorite,
      addFavorite,
      removeFavorite,
      toggleFavorite,
      clearFavorites,
    }),
    [activeSlugs, activeReady, isFavorite, addFavorite, removeFavorite, toggleFavorite, clearFavorites],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }

  return context;
}
