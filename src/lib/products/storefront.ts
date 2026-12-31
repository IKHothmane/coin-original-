import { useEffect, useState, useSyncExternalStore } from "react";
import type { CatalogProduct } from "@/components/catalog-data";
import { fetchCatalogProducts, fetchCatalogProductBySlug } from "@/lib/products/remote";
import { createCatalogCache } from "./catalog-cache";

const cache = createCatalogCache(fetchCatalogProducts, fetchCatalogProductBySlug);
export const invalidateStoreCatalog = cache.invalidate;
export async function fetchCatalogProductsForStore(): Promise<CatalogProduct[]> {
  if (typeof window === "undefined") return (await fetchCatalogProducts()).filter(p=>!p.hidden);
  return cache.refresh();
}
export async function fetchCatalogProductBySlugForStore(slug: string): Promise<CatalogProduct | null> {
  return slug ? cache.detail(slug) : null;
}
export async function fetchFeaturedProductsForStore() {
  const products = await fetchCatalogProductsForStore();
  return products.slice(0,4).map(product=>({slug: product.slug,name:product.name,description:product.description,price:product.price,compareAtPrice:product.compareAtPrice,badge:product.badge?.label,badgeTone:product.badge?.tone,image:product.image}));
}
export function useStoreProducts() {
  const snapshot = useSyncExternalStore(cache.subscribe, cache.getSnapshot, cache.getServerSnapshot);
  useEffect(()=>{
    const refresh = () => { if(document.visibilityState !== "hidden") void cache.refresh().catch(()=>{}); };
    refresh();
    window.addEventListener("focus",refresh);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);};
  },[]);
  return snapshot;
}
export function useStoreProduct(slug: string, initial?: CatalogProduct) {
  const revision = useSyncExternalStore(cache.subscribe,cache.getRevision,cache.getServerRevision);
  const [state,setState] = useState(()=>({slug,product:initial ?? (typeof window !== "undefined" ? cache.peekDetail(slug) : undefined),error:null as string|null}));
  useEffect(()=>{
    let cancelled=false;
    if(initial) {setState({slug,product:initial,error:null}); return;}
    const cached=cache.peekDetail(slug);
    setState({slug,product:cached,error:null});
    void cache.detail(slug).then(product=>{if(!cancelled)setState({slug,product,error:null});}).catch(error=>{if(!cancelled)setState({slug,product:null,error:error instanceof Error?error.message:"Erreur de chargement"});});
    return ()=>{cancelled=true;};
  },[slug,initial,revision]);
  const product=state.slug===slug?state.product:undefined;
  return {product:product??null,loading:product===undefined,error:state.slug===slug?state.error:null};
}
