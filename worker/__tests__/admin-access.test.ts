// @vitest-environment node
import { expect, it } from "vitest";
import { adminLogin, requireAdmin, logout } from "../auth";
import { hashPassword } from "../password";
import type { Env } from "../http";

it("ouvre puis révoque une session admin sans consulter les comptes", async () => {
  const password = crypto.randomUUID();
  const {hash, salt} = await hashPassword(password);
  const active = new Set<string>();
  const db = {
    prepare(sql:string) {
      if(!sql.includes("admin_sessions") && !sql.includes("rate_limits")) throw Error(sql);
      return { bind(key:string) {
        return {
          first:()=>sql.includes("rate_limits") ? {count:1} : active.has(key),
          run:()=>sql.startsWith("INSERT") ? active.add(key) : active.delete(key),
        };
      }};
    },
    batch(statements:{run():unknown}[]) { statements.forEach(q=>q.run()); }
  };
  const env = {DB:db,ADMIN_PASSWORD_HASH:hash,ADMIN_PASSWORD_SALT:salt} as unknown as Env;
  const login=(value:string)=>adminLogin(new Request("https://shop.test/api/auth/admin",{
    method:"POST", body:JSON.stringify({password:value})
  }),env);
  await expect(login("incorrect")).rejects.toMatchObject({status:401});
  const result=await login(password);
  const cookie=result.headers.get("set-cookie")!;
  expect(cookie).toContain("HttpOnly");
  expect(cookie).toContain("Secure");
  const req=new Request("https://shop.test/api/dashboard",{headers:{Cookie:cookie.split(";")[0]}});
  expect((await requireAdmin(req,env)).role).toBe("admin");
  await logout(req,env);
  await expect(requireAdmin(req,env)).rejects.toMatchObject({status:401});
});
