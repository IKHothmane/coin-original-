import { readFileSync } from "node:fs";
import ts from "typescript";

const { config, error } = ts.parseConfigFileTextToJson("wrangler.jsonc",
  readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
if (error) throw new Error("Configuration Wrangler invalide.");
const account = config.account_id;
const database = config.d1_databases.find(d => d.binding === "DB");
const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
if (!token) {
  console.error("Jeton absent. Utilisez la fenêtre PowerShell où vous avez défini CLOUDFLARE_API_TOKEN.");
  process.exit(1);
}
if (!/^[a-f0-9]{32}$/.test(account) || !/^[a-f0-9-]{36}$/.test(database?.database_id)) {
  throw new Error("Vérifiez les identifiants dans wrangler.jsonc.");
}

async function check(label, path, matches = () => true) {
  try {
    const response = await fetch("https://api.cloudflare.com/client/v4/" + path, {
      method: "GET",
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.success) {
      console.log(label, "— HTTP", response.status, "code", Number(data?.errors?.[0]?.code) || "inconnu");
      return false;
    }
    const ok = matches(data.result);
    console.log(label, ok ? "— OK" : "— résultat inattendu");
    return ok;
  } catch {
    console.log(label, "— requête impossible, vérifiez la connexion réseau");
    return false;
  }
}

const root = "accounts/" + account;
const [valid, visible, d1, workers] = await Promise.all([
  check("Jeton utilisateur", "user/tokens/verify", t => t?.status === "active"),
  check("Compte client", root, a => a?.id === account),
  check("Base D1 coin-original", root + "/d1/database/" + database.database_id,
    d => d?.uuid === database.database_id && d.name === database.database_name),
  check("Liste des Workers", root + "/workers/scripts", Array.isArray),
]);
if (d1 && workers) {
  console.log("Accès en lecture confirmé. Aucune écriture testée.");
} else {
  process.exitCode = 1;
  if (valid && !visible && !d1 && !workers) {
    console.log("Vérifiez que les ressources du jeton incluent le compte du client et que votre rôle y est actif.");
  } else if (valid && (visible || d1 || workers)) {
    if (!d1) console.log("Vérifiez les droits D1 et le nom de la base.");
    if (!workers) console.log("Vérifiez les droits Workers Scripts.");
  }
}
