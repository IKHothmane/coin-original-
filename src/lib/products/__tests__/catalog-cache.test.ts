// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCatalogCache } from "../catalog-cache";
import type { CatalogProduct } from "@/components/catalog-data";
const p: CatalogProduct = {slug:"one", name:"One", brand:"BLOC 212", category:"Chaussures", price:"100 DH",description:"",image:"/photo.webp",gallery:[],sizes:["42"]};
afterEach(()=>vi.restoreAllMocks());
describe("catalogue navigation cache",()=>{
  it("deduplicates simultaneous and subsequent page requests",async()=>{
    const list=vi.fn(async()=>[p]); const c=createCatalogCache(list,vi.fn(async()=>p));
    await Promise.all([c.refresh(),c.refresh(),c.refresh()]); await c.refresh();
    expect(list).toHaveBeenCalledTimes(1); expect(c.getSnapshot().products).toEqual([p]);
  });
  it("keeps existing products while revalidating after expiry",async()=>{
    let time=1; vi.spyOn(Date,"now").mockImplementation(()=>time);
    let complete!: (p:CatalogProduct[])=>void; const list=vi.fn().mockResolvedValueOnce([p]).mockImplementationOnce(()=>new Promise(r=>{complete=r;}));
    const c=createCatalogCache(list,vi.fn(async()=>p)); await c.refresh(); time+=60_001; const pending=c.refresh();
    expect(c.getSnapshot().loading).toBe(false); expect(c.getSnapshot().products).toEqual([p]);
    complete([{...p,name:"Updated"}]); await pending; expect(c.getSnapshot().products[0].name).toBe("Updated");
  });
  it("invalidates old data after a mutation and rejects hidden results",async()=>{
    const list=vi.fn().mockResolvedValueOnce([p]).mockResolvedValueOnce([{...p,hidden:true}]); const c=createCatalogCache(list,vi.fn(async()=>p));
    await c.refresh(); c.invalidate(); await c.refresh(); expect(c.getSnapshot().products).toEqual([]); expect(list).toHaveBeenCalledTimes(2);
  });
  it("does not restore results from an invalidated request",async()=>{
    let complete!: (p:CatalogProduct[])=>void; const list=vi.fn().mockImplementationOnce(()=>new Promise(r=>{complete=r;})).mockResolvedValueOnce([]);
    const c=createCatalogCache(list,vi.fn(async()=>p)); const old=c.refresh(); c.invalidate(); await c.refresh(); complete([p]); await old;
    expect(c.getSnapshot().products).toEqual([]);
  });
  it("loads product detail once until invalidation",async()=>{
    const detail=vi.fn(async()=>p); const c=createCatalogCache(vi.fn(async()=>[p]),detail);
    await Promise.all([c.detail("one"),c.detail("one")]); expect(c.peekDetail("one")).toEqual(p); await c.detail("one"); expect(detail).toHaveBeenCalledTimes(1); c.invalidate(); await c.detail("one"); expect(detail).toHaveBeenCalledTimes(2);
  });
});
