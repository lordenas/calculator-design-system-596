import type { Metadata } from "next";
import HomePage from "@/pages/Index";
import { StructuredData } from "../../components/StructuredData";
import { buildAlternateLanguages } from "../../lib/alternates";
import {
  buildCalculatorSocialMetadata,
  getOgImagePath,
} from "../../lib/calculator-metadata";
import { getServerTranslation } from "./i18n";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { notFound } from "next/navigation";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

type PageParams = { lang: string; country: string };
type PageProps = {
  params: Promise<PageParams>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const title = t("seo.home.title");
  const description = t("seo.home.description");
  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}`;

  return {
    title,
    description,
    keywords: t("seo.home.keywords", { returnObjects: true }) as string[],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "",
        resolvedParams.country,
        resolvedParams.lang,
      ),
    },
    ...buildCalculatorSocialMetadata({
      title,
      description,
      url: canonicalUrl,
      lang: resolvedParams.lang,
      imagePath: getOgImagePath("default", resolvedParams.lang),
    }),
  };
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: t("seo.home.siteName"),
    description: t("seo.home.siteDescription"),
    url: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}`,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <StructuredData data={structuredData} />
      <HomePage />
    </>
  );
}
