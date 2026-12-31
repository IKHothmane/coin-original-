// @vitest-environment node
import { expect, it } from "vitest";
import { parseProduct, productImage } from "../products";

const photo = "data:image/webp;base64," + btoa("photo");
const stored = JSON.stringify({ slug: "sabot", image: "", gallery: [{ src: photo, alt: "Sabot" }] });
const env = { DB: { prepare: () => ({ bind: () => ({ first: async () => ({ data: stored }) }) }) } } as never;

it("retrouve la photo principale depuis la galerie", () => {
  expect(parseProduct(stored).image).toBe(photo);
});

it("sert la photo d'un produit comme un fichier image", async () => {
  const response = await productImage(new Request("https://shop.test/api/products/sabot/image"), env, "sabot");
  expect(response.headers.get("Content-Type")).toBe("image/webp");
  expect(await response.text()).toBe("photo");
});
