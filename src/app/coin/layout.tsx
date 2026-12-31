import type { Metadata, Viewport } from "next";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: { absolute: "BLOC 212 Admin" },
  manifest: "/admin.webmanifest",
  applicationName: "BLOC 212 Admin",
  appleWebApp: { capable: true, title: "BLOC Admin" },
  icons: { icon: "/admin-192.png", apple: "/admin-180.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#110f10" };

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
