// @vitest-environment node
import {describe, expect, it} from "vitest";
import {account, customers, dashboard} from "../auth";
import type {Env} from "../http";

const req = (payload?:unknown) => new Request("https://shop.test/api/account",payload===undefined?{}:{
  headers:{"Content-Type":"application/json",Cookie:"co_session=fixture"},
  method:"POST",body:JSON.stringify(payload)
});

function customerEnv() {
  const user={id:"customer",role:"customer",addresses:"[]",notifications:1};
  const statement={bind:()=>statement,first:async()=>user};
  return {DB:{prepare:()=>statement}} as unknown as Env;
}

describe("Espace client D1",()=>{
  it("refuse les profils anonymes",async()=>{
    await expect(account(req(),customerEnv())).rejects.toMatchObject({status:401});
  });
  it("réserve les clients et statistiques à l’administration",async()=>{
    for(const endpoint of [customers,dashboard]){
      await expect(endpoint(req({}),customerEnv())).rejects.toMatchObject({status:403});
    }
  });
  it("refuse les adresses incomplètes et les profils sans nom",async()=>{
    for(const payload of [
      {action:"addresses",addresses:[{city:"Rabat"}]},
      {action:"addresses",addresses:Array(21).fill({street:"Rue",city:"Rabat"})},
      {action:"profile",name:"   "},
      {action:"role",role:"admin"}
    ]){
      await expect(account(req(payload),customerEnv())).rejects.toMatchObject({status:400});
    }
  });
});
