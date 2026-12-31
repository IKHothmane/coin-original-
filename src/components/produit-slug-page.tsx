"use client";
import {ProductPage} from "./product-page";
export function ProduitSlugPage({slug}:{slug:string}){
 return <ProductPage key={slug} slug={slug}/>;
}
