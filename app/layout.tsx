import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";
import { defaultLanguage } from "@shared/i18n-config";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Calcify - Free Online Calculators",
    template: "%s | Calcify",
  },
  description:
    "Free online calculators for finance, taxes, salary, investments, and everyday calculations.",
  keywords: [
    "calculator",
    "mortgage calculator",
    "tax calculator",
    "salary calculator",
    "loan calculator",
    "investment calculator",
    "free calculator online",
    "financial calculator",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={defaultLanguage} suppressHydrationWarning>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
