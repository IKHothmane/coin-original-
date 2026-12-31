// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Env } from "../http";
import { vapidHeader } from "../push";

describe("signature VAPID", () => {
  it("produit un JWT verifiable avec la cle publique", async () => {
    const algorithm = { name: "ECDSA", namedCurve: "P-256" };
    const pair = (await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"])) as CryptoKeyPair;
    const env = {
      VAPID_PUBLIC_KEY: "cle",
      VAPID_PRIVATE_JWK: JSON.stringify(await crypto.subtle.exportKey("jwk", pair.privateKey)),
    } as Env;

    const header = await vapidHeader(env, "https://push.example/abc");
    const [, token] = header.match(/^vapid t=([^,]+), k=cle$/)!;
    const [head, claims, signature] = token.split(".");
    const valid = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      pair.publicKey,
      Buffer.from(signature, "base64url"),
      new TextEncoder().encode(`${head}.${claims}`),
    );
    expect(valid).toBe(true);
    expect(JSON.parse(Buffer.from(claims, "base64url").toString()).aud).toBe("https://push.example");
  });
});
