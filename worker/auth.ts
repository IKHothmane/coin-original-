import {
  clientIp,
  HttpError,
  json,
  rateLimit,
  readJson,
  text,
  type Env,
} from "./http";
import { hashPassword, verifyFirebaseScrypt, verifyPbkdf2 } from "./password";

const SESSION_COOKIE = "co_session";

export type UserRow = {
  id: string;
  email: string;
  name: string;
  phone: string;
  addresses: string;
  notifications: number;
  read_at: string;
  role: "customer" | "admin";
  email_verified: number;
  password_algo: "pbkdf2" | "firebase" | null;
  password_hash: string | null;
  password_salt: string | null;
  google_sub: string | null;
};

function publicUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.name,
    phoneNumber: user.phone,
    role: user.role,
  };
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function readCookie(request: Request) {
  const match = request.headers
    .get("Cookie")
    ?.match(new RegExp(`(?:^|; )${SESSION_COOKIE}=([^;]+)`));
  return match?.[1] ?? null;
}

function sessionCookie(request: Request, value: string, maxAge: number) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

const adminIdentity: UserRow = {
  id: "", email: "", name: "Administration", role: "admin",
  phone: "", addresses: "[]", notifications: 1, read_at: "",
  email_verified: 0, password_algo: null, password_hash: null, password_salt: null, google_sub: null,
};

export async function adminLogin(request: Request, env: Env) {
  const hash = env.ADMIN_PASSWORD_HASH;
  const salt = env.ADMIN_PASSWORD_SALT;
  if (!hash || !salt) throw new HttpError(503, "Accès administrateur non configuré.");
  await rateLimit(env, "admin:" + clientIp(request), 8, 900);
  const { password } = await readJson(request);
  if (typeof password !== "string" || !password.length || password.length > 200 ||
      !await verifyPbkdf2(password, hash, salt)) {
    throw new HttpError(401, "Mot de passe incorrect.");
  }
  const token = "admin." + crypto.randomUUID() + crypto.randomUUID();
  const now = Math.floor(Date.now()/1000);
  const ttl = 8 * 3600;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").bind(now),
    env.DB.prepare("INSERT INTO admin_sessions(token_hash,expires_at) VALUES (?,?)")
      .bind(await sha256(token + hash),now+ttl)
  ]);
  return json({ok:true},200,{"Set-Cookie":sessionCookie(request,token,ttl)});
}

export async function getUser(
  request: Request,
  env: Env,
): Promise<UserRow | null> {
  const token = readCookie(request);
  if (!token) return null;
  if (token.startsWith("admin.")) {
    if (!env.ADMIN_PASSWORD_HASH || !env.ADMIN_PASSWORD_SALT) return null;
    const session = await env.DB.prepare("SELECT 1 FROM admin_sessions WHERE token_hash=? AND expires_at>?")
      .bind(await sha256(token + env.ADMIN_PASSWORD_HASH), Math.floor(Date.now()/1000)).first();
    return session ? adminIdentity : null;
  }
  return env.DB.prepare(
    `SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE users.role = 'customer' AND sessions.token_hash = ? AND sessions.expires_at > ?`,
  )
    .bind(await sha256(token), Math.floor(Date.now() / 1000))
    .first<UserRow>();
}

export async function requireUser(request: Request, env: Env) {
  const user = await getUser(request, env);
  if (!user) throw new HttpError(401, "Connexion requise.");
  return user;
}

export async function requireAdmin(request: Request, env: Env) {
  const user = await requireUser(request, env);
  if (user.role !== "admin")
    throw new HttpError(403, "Acces reserve a l'administrateur.");
  return user;
}

async function checkPassword(env: Env, user: UserRow, password: string) {
  if (!user.password_hash || !user.password_salt) return false;
  if (user.password_algo === "pbkdf2")
    return verifyPbkdf2(password, user.password_hash, user.password_salt);
  if (!env.FIREBASE_SCRYPT_SIGNER_KEY) return false;

  const valid = await verifyFirebaseScrypt(
    password,
    user.password_hash,
    user.password_salt,
    {
      signerKey: env.FIREBASE_SCRYPT_SIGNER_KEY,
      saltSeparator: env.FIREBASE_SCRYPT_SALT_SEPARATOR ?? "Bw==",
      rounds: Number(env.FIREBASE_SCRYPT_ROUNDS ?? 8),
      memCost: Number(env.FIREBASE_SCRYPT_MEM_COST ?? 14),
    },
  );
  if (valid) {
    // Ancien compte Firebase : on remplace le hash a la premiere connexion reussie.
    const { hash, salt } = await hashPassword(password);
    await env.DB.prepare(
      "UPDATE users SET password_algo = 'pbkdf2', password_hash = ?, password_salt = ? WHERE id = ?",
    )
      .bind(hash, salt, user.id)
      .run();
  }
  return valid;
}

export async function me(request: Request, env: Env) {
  const user = await getUser(request, env);
  return json({
    user: user ? publicUser(user) : null
  });
}

export async function logout(request: Request, env: Env) {
  const token = readCookie(request);
  if (token?.startsWith("admin.")) {
    await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?")
      .bind(await sha256(token + env.ADMIN_PASSWORD_HASH)).run();
  } else if (token)
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await sha256(token))
      .run();
  return json({ ok: true }, 200, {
    "Set-Cookie": sessionCookie(request, "", 0),
  });
}

export async function account(request: Request, env: Env) {
  const user = await requireUser(request, env);
  const db = env.DB;
  if (user.role === "admin") {
    if(request.method==="GET"){
      const prefs=await db.prepare("SELECT * FROM admin_preferences WHERE id=1").first<{notifications:number;read_at:string}>();
      return json({addresses:[],password:false,notifications:!!prefs?.notifications,readAt:prefs?.read_at || ""});
    }
    const body=await readJson(request);
    if(body.action==="read")await db.prepare("UPDATE admin_preferences SET read_at=? WHERE id=1").bind(new Date().toISOString()).run();
    else if(body.action==="notifications")await db.prepare("UPDATE admin_preferences SET notifications=? WHERE id=1").bind(body.enabled===true?1:0).run();
    else throw new HttpError(403,"Action indisponible.");
    return json({ok:true});
  }
  if (request.method === "GET")
    return json({
      addresses: JSON.parse(user.addresses),
      notifications: !!user.notifications,
      readAt: user.read_at,
      password: !!user.password_hash,
    });
  const body = await readJson(request);
  switch (body.action) {
    case "profile": {
      const name = text(body.name, 100);
      if (!name) throw new HttpError(400, "Nom obligatoire");
      await db
        .prepare("UPDATE users SET name=?, phone=? WHERE id=?")
        .bind(name, text(body.phone, 30), user.id)
        .run();
      break;
    }
    case "addresses": {
      if (!Array.isArray(body.addresses) || body.addresses.length > 20)
        throw new HttpError(400, "Maximum 20 adresses");
      const addresses = body.addresses.map((a) => {
        const city = text(a?.city, 100),
          street = text(a?.street, 250);
        if (!city || !street) throw new HttpError(400, "Adresse incomplète");
        return { city, street, postal: text(a?.postal, 20) };
      });
      const result = await db
        .prepare("UPDATE users SET addresses=? WHERE id=? AND addresses=?")
        .bind(JSON.stringify(addresses), user.id, JSON.stringify(body.previous))
        .run();
      if (!result.meta.changes)
        throw new HttpError(409, "Actualisez vos adresses avant de continuer.");
      break;
    }
    case "notifications":
      await db
        .prepare("UPDATE users SET notifications=? WHERE id=?")
        .bind(body.enabled === true ? 1 : 0, user.id)
        .run();
      break;
    case "read":
      await db
        .prepare("UPDATE users SET read_at=? WHERE id=?")
        .bind(new Date().toISOString(), user.id)
        .run();
      break;
    case "password":
    case "delete": {
      await rateLimit(env, "confirm:" + user.id, 6, 900);
      if (
        typeof body.current !== "string" ||
        body.current.length > 200 ||
        !user.password_hash ||
        !(await checkPassword(env, user, body.current))
      )
        throw new HttpError(403, "Mot de passe incorrect.");
      if (body.action === "delete") {
        await db
          .prepare("DELETE FROM users WHERE id=? AND role='customer'")
          .bind(user.id)
          .run();
        return logout(request, env);
      }
      if (
        typeof body.next !== "string" ||
        body.next.length < 8 ||
        body.next.length > 200
      )
        throw new HttpError(400, "Mot de passe invalide.");
      const { hash, salt } = await hashPassword(body.next);
      await db.batch([
        db
          .prepare(
            "UPDATE users SET password_algo='pbkdf2',password_hash=?,password_salt=? WHERE id=?",
          )
          .bind(hash, salt, user.id),
        db.prepare("DELETE FROM sessions WHERE user_id=?").bind(user.id),
      ]);
      return logout(request, env);
    }
    default:
      throw new HttpError(400, "Action inconnue");
  }
  return json({ ok: true });
}

export async function customers(request: Request, env: Env) {
  await requireAdmin(request, env);
  const { results } = await env.DB.prepare(
    "SELECT id,name,email,phone,created_at FROM users WHERE role='customer' ORDER BY created_at DESC",
  ).all();
  return json({ clients: results });
}

export async function dashboard(request: Request, env: Env) {
  await requireAdmin(request, env);
  const stats = await env.DB.prepare(
      `SELECT count(*) AS orders,
    COALESCE(sum(CASE WHEN status='delivered' THEN total ELSE 0 END),0) AS sales,
    (SELECT count(*) FROM products WHERE hidden=0) AS products,
    count(DISTINCT replace(json_extract(customer,'$.phone'),' ','')) AS clients FROM orders`,
  ).first();
  // Sert aux alertes de l'admin : léger, sans les photos des articles.
  const last = await env.DB.prepare(
    "SELECT id, json_extract(customer,'$.fullName') AS name, total, created_at FROM orders ORDER BY created_at DESC LIMIT 1",
  ).first<{ id: string; name: string; total: number; created_at: string }>();
  const latest = last ? { id: last.id, name: last.name, total: last.total, createdAt: last.created_at } : null;
  return json({ ...stats, latest });
}
