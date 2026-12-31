// Exporte Firestore (et les comptes) vers data-export/import.sql. Lecture seule cote Firebase.
//
// node scripts/firebase-to-d1.mjs --key service-account.json [--auth users.json] [--admin email]
import { createSign } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { decodeFields, favoriteSql, orderSql, productSql, userSql } from "./firestore-to-sql.mjs";

const { values: args } = parseArgs({
  options: { key: { type: "string" }, auth: { type: "string" }, admin: { type: "string" } },
});
if (!args.key) {
  console.error("Usage: node scripts/firebase-to-d1.mjs --key service-account.json [--auth users.json] [--admin email]");
  process.exit(1);
}

const account = JSON.parse(readFileSync(args.key, "utf8"));
const root = `https://firestore.googleapis.com/v1/projects/${account.project_id}/databases/(default)/documents`;

async function accessToken() {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key, "base64url");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!response.ok) throw new Error(`Authentification refusee: ${response.status} ${await response.text()}`);
  return (await response.json()).access_token;
}

const headers = { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" };

/** Requete sur une collection, y compris les sous-collections du meme nom. */
async function readCollection(collectionId, allDescendants = false) {
  const response = await fetch(`${root}:runQuery`, {
    method: "POST",
    headers,
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId, allDescendants }] } }),
  });
  if (!response.ok) throw new Error(`Lecture ${collectionId}: ${response.status} ${await response.text()}`);
  return (await response.json())
    .filter((row) => row.document)
    .map(({ document }) => ({
      path: document.name.split("/documents/")[1].split("/"),
      id: document.name.split("/").pop(),
      data: decodeFields(document.fields),
    }));
}

const products = await readCollection("products");
const orders = await readCollection("orders");
const favorites = await readCollection("favorites", true);
const users = args.auth ? JSON.parse(readFileSync(args.auth, "utf8")).users : [];

const statements = [
  ...users.map((user) => userSql(user, args.admin)).filter(Boolean),
  ...products.map(productSql),
  ...orders.map(orderSql),
  ...favorites.filter((f) => f.path[0] === "users").map((f) => favoriteSql(f.path[1], f.id, f.data.favoritedAt)),
];

mkdirSync("data-export", { recursive: true });
writeFileSync("data-export/firestore.json", JSON.stringify({ products, orders, favorites }, null, 2));
writeFileSync("data-export/import.sql", `${statements.join("\n")}\n`);

console.log(`${users.length} comptes, ${products.length} produits, ${orders.length} commandes, ${favorites.length} favoris.`);
const tooLarge = statements.filter((statement) => Buffer.byteLength(statement) > 100_000).length;
if (tooLarge) console.warn(`ATTENTION: ${tooLarge} requete(s) depassent la limite D1 de 100 Ko (images en base64 ?).`);
