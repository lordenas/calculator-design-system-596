import type { Metadata } from "next";
import CalculatorPage from "@/pages/Calculator";
import MortgageCalculatorPage from "@/pages/MortgageCalculator";
import { StructuredData } from "../../../../components/StructuredData";
import {
  calculatorMetadata,
  isCalculatorAvailable,
} from "@shared/calculator-data";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { notFound } from "next/navigation";
import { getServerTranslation } from "../../i18n";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

type PageProps = {
  params: Promise<{ lang: string; country: string; id: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isCalculatorAvailable(resolvedParams.id, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[resolvedParams.id];
  const title = t(`calculatorNames.${resolvedParams.id}`, {
    defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
  });
  const description = t(`calculatorDescriptions.${resolvedParams.id}`, {
    defaultValue:
      metadata?.description ?? t("seo.calculator.descriptionFallback"),
  });

  return {
    title,
    description,
    keywords: metadata?.searches ?? [t("seo.calculator.keywordsFallback")],
    alternates: {
      canonical: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/calculator/${resolvedParams.id}`,
    },
  };
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isCalculatorAvailable(resolvedParams.id, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[resolvedParams.id];

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t(`calculatorNames.${resolvedParams.id}`, {
      defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
    }),
    description: t(`calculatorDescriptions.${resolvedParams.id}`, {
      defaultValue:
        metadata?.description ?? t("seo.calculator.descriptionFallback"),
    }),
    url: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/calculator/${resolvedParams.id}`,
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
  };

  const calculatorPageMap: Record<string, JSX.Element> = {
    mortgage: <MortgageCalculatorPage calculatorId={resolvedParams.id} />,
  };

  return (
    <>
      <StructuredData data={structuredData} />
      {calculatorPageMap[resolvedParams.id] ?? (
        <CalculatorPage calculatorId={resolvedParams.id} />
      )}
    </>
  );
}
