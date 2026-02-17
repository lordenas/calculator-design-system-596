import type { Metadata } from "next";
import DepositCalculatorPage from "@/pages/DepositCalculator";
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
const calculatorId = "deposit";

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
  const title = t(`calculatorNames.${calculatorId}`, {
    defaultValue: metadata?.name ?? "Deposit Calculator",
  });
  const description = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue:
      metadata?.description ??
      "Calculate deposit interest with capitalization, top-ups, and withdrawals.",
  });

  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/deposit`;
  return {
    title,
    description,
    keywords: metadata?.searches ?? ["deposit calculator", "savings calculator"],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "deposit",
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

  const schemaName = t(`calculatorNames.${calculatorId}`, {
    defaultValue: metadata?.name ?? "Deposit Calculator",
  });
  const schemaDescription = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue:
      metadata?.description ??
      "Calculate deposit interest with capitalization, top-ups, and withdrawals.",
  });
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/deposit`;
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
      <DepositCalculatorPage
        calculatorId={calculatorId}
        breadcrumbItems={breadcrumbItems}
      />
    </>
  );
}
