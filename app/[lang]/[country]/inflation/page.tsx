import type { Metadata } from "next";
import InflationCalculatorPage from "@/pages/InflationCalculator";
import { StructuredData } from "../../../components/StructuredData";
import {
  calculatorMetadata,
  isCalculatorAvailable,
} from "@shared/calculator-data";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { notFound } from "next/navigation";
import { getServerTranslation } from "../i18n";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const calculatorId = "inflation";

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
      : t("seo.inflation.titleInCountry", {
          country: countryName,
          defaultValue: `${metadata?.name ?? "Inflation Calculator"} in ${countryName}`,
        });
  const description = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue:
      metadata?.description ?? t("seo.calculator.descriptionFallback"),
  });

  return {
    title,
    description,
    keywords: metadata?.searches ?? [t("seo.calculator.keywordsFallback")],
    alternates: {
      canonical: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/inflation`,
    },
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

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name:
      resolvedParams.country === "global"
        ? t(`calculatorNames.${calculatorId}`, {
            defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
          })
        : t("seo.inflation.titleInCountry", {
            country: countryNameForStructured,
            defaultValue: `${metadata?.name ?? "Inflation Calculator"} in ${countryNameForStructured}`,
          }),
    description: t(`calculatorDescriptions.${calculatorId}`, {
      defaultValue:
        metadata?.description ?? t("seo.calculator.descriptionFallback"),
    }),
    url: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/inflation`,
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
  };

  return (
    <>
      <StructuredData data={structuredData} />
      <InflationCalculatorPage calculatorId={calculatorId} />
    </>
  );
}
