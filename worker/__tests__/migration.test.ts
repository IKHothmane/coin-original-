// @vitest-environment node
import { describe, expect, it } from "vitest";
import { decodeFields, favoriteSql, normalizeOrder, productSql, userSql } from "../../scripts/firestore-to-sql.mjs";
import { hashPassword, verifyFirebaseScrypt, verifyPbkdf2 } from "../password";

// Vecteur de reference publie dans le depot firebase/scrypt.
const params = {
  signerKey: "jxspr8Ki0RYycVU8zykbdLGjFQ3McFUH0uiiTvC8pVMXAn210wjLNmdZJzxUECKbm0QsEmYUSDzZvpjeJ9WmXA==",
  saltSeparator: "Bw==",
  rounds: 8,
  memCost: 14,
};
const hash = "lSrfV15cpx95/sZS2W9c9Kp6i/LVgQNDNC/qzrCnh1SAyZvqmZqAjTdn3aoItz+VHjoZilo78198JAdRuid5lQ==";

describe("mots de passe", () => {
  it("accepte un hash exporte de Firebase et refuse un mauvais mot de passe", async () => {
    expect(await verifyFirebaseScrypt("user1password", hash, "42xEC+ixf3L2lw==", params)).toBe(true);
    expect(await verifyFirebaseScrypt("autre", hash, "42xEC+ixf3L2lw==", params)).toBe(false);
  });

  it("verifie les nouveaux hash PBKDF2", async () => {
    const stored = await hashPassword("motdepasse1");
    expect(await verifyPbkdf2("motdepasse1", stored.hash, stored.salt)).toBe(true);
    expect(await verifyPbkdf2("motdepasse2", stored.hash, stored.salt)).toBe(false);
  });
});

describe("import Firestore", () => {
  it("decode et normalise l'ancien format de commande", () => {
    const data = decodeFields({
      userName: { stringValue: "Sara" },
      totalAmount: { integerValue: "900" },
      address: { mapValue: { fields: { city: { stringValue: "Rabat" }, street: { stringValue: "Rue 1" } } } },
      items: {
        arrayValue: {
          values: [{ mapValue: { fields: { productId: { stringValue: "p1" }, quantity: { integerValue: "2" } } } }],
        },
      },
    });
    const order = normalizeOrder(data);
    expect(order.total).toBe(900);
    expect(order.customer).toMatchObject({ fullName: "Sara", city: "Rabat", address: "Rue 1" });
    expect(order.items[0]).toMatchObject({ slug: "p1", quantity: 2 });
  });

  it("echappe les apostrophes et ne donne le role admin que sur demande", () => {
    const user = { localId: "u1", email: "Admin@x.ma", displayName: "L'admin" };
    expect(userSql(user, undefined)).toContain("'customer'");
    expect(userSql(user, "admin@x.ma")).toContain("'L''admin', 'admin'");
  });
});

describe("requetes produits et favoris", () => {
  it("echappe les apostrophes", () => {
    const sql = productSql({ id: "p1", data: { name: "L'original", hidden: true } });
    expect(sql).toContain("L''original");
    expect(sql).toContain("'p1'");
    expect(favoriteSql("u'1", "p1", "2026-01-01T00:00:00Z")).toContain("WHERE id = 'u''1';");
  });
});
