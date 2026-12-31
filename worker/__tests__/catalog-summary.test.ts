// @vitest-environment node
import { expect,it,vi } from "vitest";
import { listProducts } from "../products";
import type { Env } from "../http";
vi.mock("../auth",()=>({requireAdmin:vi.fn(async()=>{throw new Error("Unauthorized");}),getUser:vi.fn(async()=>null)}));
it("public summary selects only visible rows and returns versioned image URLs instead of base64",async()=>{
 const prepare=vi.fn((sql:string)=>{expect(sql).toContain("WHERE hidden=0"); expect(sql).toContain("json_remove(data, '$.image', '$.gallery')"); return {all:async()=>({results:[{slug:"sample",updated_at:42,data:JSON.stringify({slug:"sample",name:"Sample"}),inline_image:1,image:""}]})};});
 const response=await listProducts(new Request("https://shop.test/api/products?view=summary"),{DB:{prepare}} as unknown as Env);
 expect(await response.json()).toEqual({products:[{slug:"sample",name:"Sample",image:"/api/products/sample/image?v=42",gallery:[{src:"/api/products/sample/image?v=42",alt:"Sample"}]}]}); expect(prepare).toHaveBeenCalledOnce();
});
it("does not access the database for unauthenticated admin summary",async()=>{
 const prepare=vi.fn(); await expect(listProducts(new Request("https://shop.test/api/products?view=admin-summary"),{DB:{prepare}} as unknown as Env)).rejects.toThrow("Unauthorized"); expect(prepare).not.toHaveBeenCalled();
});
