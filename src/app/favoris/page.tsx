import type { Metadata } from "next";
import { FavoritesPage } from "@/components/favorites-page";

export const metadata: Metadata = {
  title: "Vos favoris | BLOC 212",
  description: "Retrouve tes articles preferes chez BLOC 212.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function FavorisRoute() {
  return <FavoritesPage />;
}
