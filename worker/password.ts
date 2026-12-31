import { createCipheriv, scrypt, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

// 100 000 est le maximum accepte par le runtime Workers.
const PBKDF2_ITERATIONS = 100_000;

async function pbkdf2(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  );
  return Buffer.from(bits);
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return {
    hash: (await pbkdf2(password, salt)).toString("base64"),
    salt: Buffer.from(salt).toString("base64"),
  };
}

function safeEqual(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function verifyPbkdf2(password: string, hash: string, salt: string) {
  return safeEqual(await pbkdf2(password, Buffer.from(salt, "base64")), Buffer.from(hash, "base64"));
}

export type FirebaseScryptParams = {
  signerKey: string;
  saltSeparator: string;
  rounds: number;
  memCost: number;
};

/** Verifie un mot de passe exporte de Firebase Auth (variante scrypt de Firebase). */
export async function verifyFirebaseScrypt(password: string, hash: string, salt: string, params: FirebaseScryptParams) {
  const fullSalt = Buffer.concat([Buffer.from(salt, "base64"), Buffer.from(params.saltSeparator, "base64")]);
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      fullSalt,
      64,
      { N: 2 ** params.memCost, r: params.rounds, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key as Buffer)),
    );
  });
  const cipher = createCipheriv("aes-256-ctr", derived.subarray(0, 32), Buffer.alloc(16));
  const computed = Buffer.concat([cipher.update(Buffer.from(params.signerKey, "base64")), cipher.final()]);
  return safeEqual(computed, Buffer.from(hash, "base64"));
}
