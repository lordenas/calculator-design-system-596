import type { Metadata } from "next";
import PeniCalculatorPage from "@/pages/PeniCalculator";
import { StructuredData } from "../../../components/StructuredData";
import {
  calculatorMetadata,
  isCalculatorAvailable,
} from "@shared/calculator-data";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { notFound } from "next/navigation";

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
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
      locale: "ru_RU",
    },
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

  const metadata = calculatorMetadata[calculatorId];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: metadata?.name ?? TITLE_RU,
    description:
      metadata?.description ??
      "Калькулятор пеней по налогам, ЖКХ и задержке зарплаты.",
    url: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/peni`,
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
  };

  return (
    <>
      <StructuredData data={structuredData} />
      <PeniCalculatorPage calculatorId={calculatorId} />
    </>
  );
}
