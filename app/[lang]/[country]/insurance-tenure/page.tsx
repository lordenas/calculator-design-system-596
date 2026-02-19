import type { Metadata } from "next";
import InsuranceTenureCalculatorPage from "@/pages/InsuranceTenureCalculator";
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
const calculatorId = "insurance-tenure";

const TITLE_RU = "Калькулятор страхового стажа";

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
    "Онлайн расчёт страхового стажа по трудовой книжке и дополнительным периодам; процент оплаты больничного 60/80/100%.";
  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/insurance-tenure`;

  return {
    title,
    description,
    keywords: metadata?.searches ?? [
      "калькулятор стажа",
      "страховой стаж",
      "стаж для больничного",
      "стаж по трудовой книжке",
    ],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "insurance-tenure",
        resolvedParams.country,
        resolvedParams.lang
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
    metadata?.description ??
    "Онлайн расчёт страхового стажа по трудовой книжке; больничный 60/80/100%.";
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/insurance-tenure`;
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
      <InsuranceTenureCalculatorPage
        calculatorId={calculatorId}
        breadcrumbItems={breadcrumbItems}
      />
    </>
  );
}
