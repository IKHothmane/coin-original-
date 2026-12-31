import { SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/json-ld";
import { MentionsLegalesPageClient } from "@/components/mentions-legales-page";

export const metadata = {
  title: "Mentions légales | BLOC 212",
  description: "Mentions légales de la boutique BLOC 212 — informations sur l'éditeur, l'hébergement et les conditions d'utilisation.",
};

export default function MentionsLegalesPage() {
  const siteUrl = SITE_URL;

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Mentions légales | BLOC 212",
    url: `${siteUrl}/mentions-legales`,
    description: "Mentions légales de la boutique BLOC 212 — informations sur l'éditeur, l'hébergement et les conditions d'utilisation.",
    publisher: {
      "@type": "Organization",
      name: "BLOC 212",
      url: siteUrl,
    },
  };

  return (
    <>
      <MentionsLegalesPageClient />
      <JsonLd data={webPageJsonLd} />
    </>
  );
}
