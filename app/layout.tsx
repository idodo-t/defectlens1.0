import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "DefectLens 2.0 — Inspection industrielle",
  description: "Inspection visuelle industrielle assistée par PatchCore.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body className="min-h-screen antialiased"><AppShell>{children}</AppShell></body></html>;
}
