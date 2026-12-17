import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import "./globals.css";
import "./welcome.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "DefectLens 1.0 — Inspection industrielle",
  description: "Inspection industrielle par intelligence artificielle.",
  icons: {
    icon: [
      { url: "/brand/favicon.ico" },
      { url: "/brand/favicon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "DefectLens 1.0 — Inspection industrielle",
    description: "Inspection industrielle par intelligence artificielle.",
    type: "website",
    images: [{ url: "/brand/defectlens-logo.png", width: 2364, height: 480, alt: "DefectLens" }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body className="min-h-screen antialiased"><AppShell>{children}</AppShell></body></html>;
}
