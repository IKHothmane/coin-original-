import { Suspense } from "react";
import { ScrollToTop } from "@/components/scroll-to-top";
import { FooterWrapper } from "@/components/footer-wrapper";
import { GoogleAnalytics } from "@/components/google-analytics";
import { I18nProvider } from "@/components/i18n-provider";

import type { Metadata, Viewport } from "next";
import { Anton, Archivo_Narrow, Hanken_Grotesk, JetBrains_Mono, Lilita_One } from "next/font/google";
import { CartProvider } from "@/components/cart-context";
import { FavoritesProvider } from "@/components/favorites-context";
import { AuthProvider } from "@/components/auth-context";
import { JsonLd } from "@/components/json-ld";
import { SITE_URL } from "@/lib/site";
import { getSupportPhoneE164, getWhatsAppHref } from "@/lib/contact";
import "./globals.css";
import "./mobile.css";

const anton = Anton({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

const archivoNarrow = Archivo_Narrow({
  variable: "--font-ui",
  subsets: ["latin"],
});

const hankenGrotesk = Hanken_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-mono-ui",
  subsets: ["latin"],
});

const lilitaOne = Lilita_One({
  variable: "--font-roca-like",
  subsets: ["latin"],
  weight: "400",
});

const siteUrl = SITE_URL;
const siteName = "BLOC 212";
const siteDescription =
  "BLOC 212 — boutique streetwear premium au Maroc. Sneakers, vetements et accessoires urbains avec paiement a la livraison. Livraison gratuite au Maroc.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  title: {
    default: `${siteName} | Streetwear Premium Maroc`,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  keywords: [
    "streetwear",
    "sneakers",
    "vetements",
    "mode urbaine",
    "Maroc",
    "Casablanca",
    "paiement a la livraison",
    "livraison gratuite",
    "bloc 212",
  ],
  authors: [{ name: "BLOC 212" }],
  creator: "BLOC 212",
  publisher: "BLOC 212",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
    languages: {
      "fr": "/",
      "ar": "/ar",
      "x-default": "/",
    },
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName,
    title: `${siteName} | Streetwear Premium Maroc`,
    description: siteDescription,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "BLOC 212 — Streetwear Premium Maroc",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} | Streetwear Premium Maroc`,
    description: siteDescription,
    images: ["/og-image.png"],
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
  icons: {
    icon: "/bloc212-mark.png",
    shortcut: "/bloc212-mark.png",
    apple: "/bloc212-mark.png",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteName,
  url: siteUrl,
  logo: `${siteUrl}/bloc212.jpg`,
  sameAs: [
    process.env.NEXT_PUBLIC_INSTAGRAM_URL,
    process.env.NEXT_PUBLIC_FACEBOOK_URL,
    process.env.NEXT_PUBLIC_TIKTOK_URL,
  ].filter(Boolean),
  contactPoint: {
    "@type": "ContactPoint",
    telephone: getSupportPhoneE164(),
    contactType: "customer service",
    areaServed: "MA",
    availableLanguage: ["French", "Arabic"],
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteName,
  url: siteUrl,
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${siteUrl}/boutique?search={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      data-theme="light"
      suppressHydrationWarning
      className={`${anton.variable} ${archivoNarrow.variable} ${hankenGrotesk.variable} ${jetBrainsMono.variable} ${lilitaOne.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <GoogleAnalytics />
        <AuthProvider>
          <CartProvider>
            <FavoritesProvider>
              <I18nProvider>
                <Suspense fallback={null}>
                  <ScrollToTop />
                </Suspense>
                <div className="site-page-content">{children}</div>
                <FooterWrapper />

              </I18nProvider>
            </FavoritesProvider>
          </CartProvider>
        </AuthProvider>
        <JsonLd data={[organizationJsonLd, websiteJsonLd]} />
      </body>
    </html>
  );
}
