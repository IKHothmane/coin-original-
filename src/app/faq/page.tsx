import type { Metadata } from "next";
import { FAQPageClient } from "@/components/faq-page";

export const metadata: Metadata = {
  title: "FAQ | BLOC 212",
  description: "Questions fréquentes sur BLOC 212 — livraison, paiement, retours et tailles.",
};

export default function FAQPage() {
  return <FAQPageClient />;
}
