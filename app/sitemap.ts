import type { MetadataRoute } from "next";
import {
  supportedLanguages,
  supportedCountries,
} from "@shared/i18n-config";
import {
  categories,
  getAllCalculatorRoutes,
  isCalculatorAvailable,
} from "@shared/calculator-data";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://calcify.example.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl.replace(/\/$/, "");
  const now = new Date().toISOString();
  const entries: MetadataRoute.Sitemap = [];

  const calculatorRoutes = getAllCalculatorRoutes();

  for (const lang of supportedLanguages) {
    for (const country of supportedCountries) {
      const prefix = `${base}/${lang}/${country}`;

      entries.push({
        url: prefix,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1,
      });

      for (const category of categories) {
        entries.push({
          url: `${prefix}/category/${category.id}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }

      for (const { id, segment } of calculatorRoutes) {
        if (!isCalculatorAvailable(id, country)) continue;
        entries.push({
          url: `${prefix}/${segment}`,
          lastModified: now,
          changeFrequency: "monthly",
          priority: 0.9,
        });
      }
    }
  }

  return entries;
}
