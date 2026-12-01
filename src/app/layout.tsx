import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "@fontsource/jetbrains-mono/700.css";
import "./globals.css";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";

export const metadata: Metadata = {
  title: "MONOLEDGER — Monochrome Expense & Subscription Ledger",
  description:
    "Pure OLED monochrome expense, subscription, budget, and approval ledger for Personal, Freelance, and Organization teams.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-black text-white min-h-screen antialiased selection:bg-white selection:text-black">
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
