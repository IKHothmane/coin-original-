// @vitest-environment node
import { describe, expect, it } from "vitest";
import { validateProductInput, parseProduct } from "../products";
import { readJson } from "../http";
import { buildProductDocument } from "../../src/lib/products/document";
import { MAX_PHOTO_CHARS, MAX_PRODUCT_BYTES, MAX_PRODUCT_REQUEST_BYTES } from "../../src/lib/products/limits";

const image = "data:image/webp;base64," + "A".repeat(MAX_PHOTO_CHARS - "data:image/webp;base64,".length - 2);
const product = () => ({ name: "Produit test", brand: "BLOC 212", category: "Vetements", priceValue: 200, image: "ignored", gallery: [{src: image, alt: "photo"}], stockBySize: { M:1, L:0 } });

describe("product storage limits", () => {
  it("stores one copy of the primary photo and only positive stock", () => {
    const input = validateProductInput({...product(), gallery: [{src:image, alt:"photo"}, {src:image, alt:"duplicate"}]});
    const doc = buildProductDocument(input);
    const stored = JSON.stringify({...doc, image:""});
    expect(doc.gallery).toHaveLength(1);
    expect(doc.stockBySize).toEqual({M:1});
    expect(stored.split(image)).toHaveLength(2);
    expect(parseProduct(stored).image).toBe(image);
  });
  it("accepts five distinct compressed photos below the row budget", () => {
    const input = validateProductInput({...product(), gallery: Array.from({length:5},(_,i)=>({src:image.slice(0,-1)+String(i),alt:`photo ${i}`}))});
    expect(new TextEncoder().encode(JSON.stringify({...buildProductDocument(input), image:""})).length).toBeLessThan(MAX_PRODUCT_BYTES);
  });
  it.each([
    {gallery:[{src:image+"AAAA",alt:"photo"}]},
    {gallery:Array.from({length:6},()=>({src:image,alt:"photo"}))},
    {description:"x".repeat(4001)},
    {stockBySize: Object.fromEntries(Array.from({length:41},(_,i)=>[String(i),1]))},
    {gallery:[{src:"javascript:alert(1)",alt:"bad"}]},
    {hidden:"false"},
    {priceValue:100_001},
    {compareAtPriceValue:100_001},
    {stockBySize:{M:10_001}},
  ])("rejects invalid or excessive data", (data) => {
    expect(()=>validateProductInput({...product(),...data})).toThrow();
  });
  it("enforces the byte limit even without Content-Length", async () => {
    const request = new Request("https://shop.test/api/products", {method:"POST",body:JSON.stringify({data:"x".repeat(MAX_PRODUCT_REQUEST_BYTES)})});
    await expect(readJson(request, MAX_PRODUCT_REQUEST_BYTES)).rejects.toMatchObject({status:413});
  });
  it("allows a valid request below the limit", async () => {
    const request = new Request("https://shop.test/api/products", {method:"POST",body:JSON.stringify(product())});
    expect(await readJson(request, MAX_PRODUCT_REQUEST_BYTES)).toMatchObject({name:"Produit test"});
  });
});
