// @vitest-environment node
import { expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { validPushEndpoint, notifyAdmins } from "../push";
import type { Env } from "../http";

it("shows the notification immediately with the app closed, without network or session", async () => {
  const handlers = new Map<string,(event:any)=>void>();
  const showNotification=vi.fn(async()=>{});
  const fetch=vi.fn(()=>{throw new Error("offline");});
  vm.runInNewContext(readFileSync("public/admin-push-sw.js","utf8"),{self:{addEventListener:(name:string,handler:(event:any)=>void)=>handlers.set(name,handler),registration:{showNotification}},fetch});
  let pending:Promise<unknown>|undefined;
  handlers.get("push")!({waitUntil:(p:Promise<unknown>)=>{pending=p;}});
  await pending;
  expect(showNotification).toHaveBeenCalledOnce(); expect(showNotification).toHaveBeenCalledWith("Nouvelle commande",expect.objectContaining({body:expect.stringContaining("Ouvrez BLOC 212 Admin")}));expect(fetch).not.toHaveBeenCalled();
});
it("accepts valid push providers and rejects arbitrary or credentialed URLs",()=>{
  for(const url of ["https://fcm.googleapis.com/fcm/send/device","https://web.push.apple.com/device","https://updates.push.services.mozilla.com/wpush/v2/device","https://wns2-par02p.notify.windows.com/device"])expect(validPushEndpoint(url)).toBe(true);
  for(const url of ["https://example.com/device","https://fcm.googleapis.com.evil.test/device","http://fcm.googleapis.com/device","https://user:pass@fcm.googleapis.com/device","https://fcm.googleapis.com:444/device"])expect(validPushEndpoint(url)).toBe(false);
});
it("does not send a push when the key configuration is missing",async()=>{
 const prepare=vi.fn();await notifyAdmins({DB:{prepare}} as unknown as Env);expect(prepare).not.toHaveBeenCalled();
});
