import type { Metadata } from "next";
import VatCalculatorPage from "@/pages/VatCalculator";
import { CalculatorStructuredData } from "../../../components/CalculatorStructuredData";
import { buildAlternateLanguages } from "../../../lib/alternates";
import {
  buildCalculatorSocialMetadata,
  getOgImagePath,
} from "../../../lib/calculator-metadata";
import {
  calculatorMetadata,
  isCalculatorAvailable,
} from "@shared/calculator-data";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { notFound } from "next/navigation";
import { getServerTranslation } from "../i18n";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const calculatorId = "vat";

type PageProps = {
  params: Promise<{ lang: string; country: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isCalculatorAvailable(calculatorId, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[calculatorId];
  const countryName = t(`country.${resolvedParams.country}`, {
    defaultValue: resolvedParams.country,
  });
  const title =
    resolvedParams.country === "global"
      ? t(`calculatorNames.${calculatorId}`, {
          defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
        })
      : t("seo.vat.titleInCountry", {
          country: countryName,
          defaultValue: `${metadata?.name ?? "VAT Calculator"} — ${countryName}`,
        });
  const description = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue:
      metadata?.description ?? t("seo.calculator.descriptionFallback"),
  });

  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/vat`;
  return {
    title,
    description,
    keywords: metadata?.searches ?? [t("seo.calculator.keywordsFallback")],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "vat",
        resolvedParams.country,
        resolvedParams.lang,
      ),
    },
    ...buildCalculatorSocialMetadata({
      title,
      description,
      url: canonicalUrl,
      lang: resolvedParams.lang,
      imagePath: getOgImagePath(calculatorId, resolvedParams.lang),
    }),
  };
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isCalculatorAvailable(calculatorId, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[calculatorId];
  const countryNameForStructured = t(`country.${resolvedParams.country}`, {
    defaultValue: resolvedParams.country,
  });

  const schemaName =
    resolvedParams.country === "global"
      ? t(`calculatorNames.${calculatorId}`, {
          defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
        })
      : t("seo.vat.titleInCountry", {
          country: countryNameForStructured,
          defaultValue: `${metadata?.name ?? "VAT Calculator"} — ${countryNameForStructured}`,
        });
  const schemaDescription = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue: metadata?.description ?? t("seo.calculator.descriptionFallback"),
  });
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/vat`;
  const baseUrl = `/${resolvedParams.lang}/${resolvedParams.country}`;
  const breadcrumbItems = [
    { label: t("breadcrumbs.home"), href: baseUrl },
    { label: schemaName },
  ];

  return (
    <>
      <CalculatorStructuredData
        calculatorId={calculatorId}
        lang={resolvedParams.lang}
        name={schemaName}
        description={schemaDescription}
        url={pageUrl}
      />
      <VatCalculatorPage
        calculatorId={calculatorId}
        breadcrumbItems={breadcrumbItems}
      />
    </>
  );
}
