import type { CatalogProduct } from "@/components/catalog-data";

const TTL = 60_000;
const CHANGE_KEY = "coin-catalog-updated";
const EMPTY: CatalogProduct[] = [];
type Snapshot = { products: CatalogProduct[]; loaded: boolean; loading: boolean; error: string | null };
const INITIAL: Snapshot = {products: EMPTY, loaded: false, loading: true, error: null};

/** Public catalogue only. Never persist photos or admin-only records in localStorage. */
export function createCatalogCache(fetchList: () => Promise<CatalogProduct[]>, fetchDetail: (slug: string) => Promise<CatalogProduct | null>) {
  let snapshot = INITIAL;
  let updatedAt = 0;
  let revision = 0;
  let pending: Promise<CatalogProduct[]> | undefined;
  const details = new Map<string, {product: CatalogProduct | null; time: number}>();
  const detailRequests = new Map<string, Promise<CatalogProduct | null>>();
  const listeners = new Set<() => void>();
  function publish(next: Snapshot) { snapshot = next; listeners.forEach(fn => fn()); }
  function refresh(): Promise<CatalogProduct[]> {
    if (snapshot.loaded && Date.now() - updatedAt < TTL) return Promise.resolve(snapshot.products);
    if (pending) return pending;
    const version = revision;
    publish({...snapshot, loading: !snapshot.loaded, error: null});
    const promise = fetchList().then(products => {
      const visible = products.filter(p => !p.hidden);
      if (version === revision) { updatedAt = Date.now(); publish({products: visible, loaded: true, loading: false, error: null}); }
      return visible;
    }).catch(error => {
      if(version === revision) publish({...snapshot, loading: false, error: error instanceof Error ? error.message : "Erreur de chargement"});
      throw error;
    }).finally(() => { if (pending === promise) pending = undefined; });
    pending = promise;
    return promise;
  }
  function invalidate() {
    revision++; updatedAt = 0; pending = undefined; details.clear(); detailRequests.clear();
    publish(INITIAL);
    if (listeners.size) void refresh().catch(() => {});
  }
  function onStorage(event: StorageEvent) { if(event.key === CHANGE_KEY) invalidate(); }
  return {
    getSnapshot: () => snapshot,
    getRevision: () => revision,
    getServerRevision: () => 0,
    getServerSnapshot: () => INITIAL,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if(listeners.size === 1 && typeof window !== "undefined") window.addEventListener("storage", onStorage);
      return () => { listeners.delete(listener); if (!listeners.size && typeof window !== "undefined") window.removeEventListener("storage",onStorage); };
    },
    refresh,
    invalidate() {
      invalidate();
      if(typeof window !== "undefined") try {window.localStorage.setItem(CHANGE_KEY, `${Date.now()}-${revision}`);} catch { /* private mode */ }
    },
    peekDetail(slug: string) { const value = details.get(slug); return value && Date.now() - value.time < TTL ? value.product : undefined; },
    async detail(slug: string) {
      if (!slug) return null;
      const cached = details.get(slug);
      if(cached && Date.now() - cached.time < TTL) return cached.product;
      const active = detailRequests.get(slug);
      if(active) return active;
      const version = revision;
      const request = fetchDetail(slug).then(product => {
        const visible = product && !product.hidden ? product : null;
        if(version === revision) {
          details.delete(slug); details.set(slug,{product:visible,time:Date.now()});
          if(details.size > 24) details.delete(details.keys().next().value!);
        }
        return visible;
      }).finally(()=>{if(detailRequests.get(slug)===request) detailRequests.delete(slug);});
      detailRequests.set(slug,request);
      return request;
    },
  };
}
