import type { Metadata } from "next";
import PeniCalculatorPage from "@/pages/PeniCalculator";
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
const calculatorId = "peni";

const TITLE_RU = "Калькулятор пеней";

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
    resolvedParams.country !== "ru" ||
    !isCalculatorAvailable(calculatorId, resolvedParams.country)
  ) {
    notFound();
  }

  const metadata = calculatorMetadata[calculatorId];
  const title = metadata?.name ?? TITLE_RU;
  const description =
    metadata?.description ??
    "Калькулятор пеней по налогам, ЖКХ и задержке зарплаты. Ключевая ставка ЦБ РФ.";
  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/peni`;

  return {
    title,
    description,
    keywords: metadata?.searches ?? [
      "калькулятор пеней",
      "расчёт пеней",
      "пени по налогам",
    ],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "peni",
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
    resolvedParams.country !== "ru" ||
    !isCalculatorAvailable(calculatorId, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[calculatorId];
  const schemaName = metadata?.name ?? TITLE_RU;
  const schemaDescription =
    metadata?.description ?? "Калькулятор пеней по налогам, ЖКХ и задержке зарплаты.";
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/peni`;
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
      <PeniCalculatorPage
        calculatorId={calculatorId}
        breadcrumbItems={breadcrumbItems}
      />
    </>
  );
}
