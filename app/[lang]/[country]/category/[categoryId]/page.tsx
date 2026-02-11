import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Zap } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageBreadcrumbs } from "../../../../components/PageBreadcrumbs";
import { buildAlternateLanguages } from "../../../../lib/alternates";
import {
  buildCalculatorSocialMetadata,
  getOgImagePath,
} from "../../../../lib/calculator-metadata";
import { StructuredData } from "../../../../components/StructuredData";
import {
  categoryData,
  getAvailableCalculatorsByCategory,
} from "@shared/calculator-data";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { getServerTranslation } from "../../i18n";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

type PageProps = {
  params: Promise<{ lang: string; country: string; categoryId: string }>;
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

  const category = categoryData[resolvedParams.categoryId];

  if (!category) {
    return {
      title: "Category not found",
      description: "The requested calculator category does not exist.",
    };
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const categoryName = t(`category.${resolvedParams.categoryId}`);
  const categoryDescription = t(
    `categoryDescription.${resolvedParams.categoryId}`,
  );
  const seoTitle = t("seo.category.title", { name: categoryName });
  const seoDescription = t("seo.category.description", {
    name: categoryName.toLowerCase(),
    description: categoryDescription,
  });
  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/category/${resolvedParams.categoryId}`;

  return {
    title: seoTitle,
    description: seoDescription,
    keywords: t("seo.category.keywords", {
      name: category.name.toLowerCase(),
      returnObjects: true,
    }) as string[],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        `category/${resolvedParams.categoryId}`,
        resolvedParams.country,
        resolvedParams.lang,
      ),
    },
    ...buildCalculatorSocialMetadata({
      title: seoTitle,
      description: seoDescription,
      url: canonicalUrl,
      lang: resolvedParams.lang,
      imagePath: getOgImagePath(
        `category-${resolvedParams.categoryId}`,
        resolvedParams.lang,
      ),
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

  const category = categoryData[resolvedParams.categoryId];
  const calculators = getAvailableCalculatorsByCategory(
    resolvedParams.categoryId,
    resolvedParams.country,
  );

  if (!category) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const categoryName = t(`category.${resolvedParams.categoryId}`);
  const categoryDescription = t(
    `categoryDescription.${resolvedParams.categoryId}`,
  );
  const seoTitle = t("seo.category.title", { name: categoryName });
  const seoDescription = t("seo.category.description", {
    name: categoryName.toLowerCase(),
    description: categoryDescription,
  });

  const baseUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}`;
  const categoryUrl = `${baseUrl}/category/${resolvedParams.categoryId}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: seoTitle,
    description: seoDescription,
    url: categoryUrl,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: calculators.length,
      itemListElement: calculators.map((calc, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: t(`calculatorNames.${calc.id}`, { defaultValue: calc.name }),
        url: calc.path
          ? `${baseUrl}${calc.path}`
          : `${baseUrl}/calculator/${calc.id}`,
      })),
    },
  };

  const homePath = `/${resolvedParams.lang}/${resolvedParams.country}`;
  const breadcrumbItems = [
    { label: t("breadcrumbs.home"), href: homePath },
    { label: categoryName },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <StructuredData data={structuredData} />

      <Header />

      <div className="px-4 md:px-6 py-3 border-b border-border">
        <div className="container max-w-6xl mx-auto">
          <PageBreadcrumbs items={breadcrumbItems} />
        </div>
      </div>

      {/* Back Button */}
      <div className="px-4 md:px-6 py-4 border-b border-border">
        <div className="container max-w-6xl mx-auto">
          <Link
            href={`/${resolvedParams.lang}/${resolvedParams.country}/`}
            className="inline-flex items-center gap-2 text-primary hover:text-primary-navy-light transition-colors"
          >
            <ChevronLeft size={18} />
            <span>{t("category.backToCategories")}</span>
          </Link>
        </div>
      </div>

      {/* Category Header */}
      <div className="px-4 md:px-6 py-5 md:py-8 bg-gradient-to-b from-background to-secondary/30 border-b border-border">
        <div className="container max-w-6xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
            {t("category.title", { name: categoryName })}
          </h1>
          <p className="text-sm text-muted-foreground">{categoryDescription}</p>
        </div>
      </div>

      {/* Calculators Grid */}
      <main id="main-content" className="flex-grow px-4 md:px-6 py-12 md:py-16">
        <div className="container max-w-6xl mx-auto">
          {calculators.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              {calculators.map((calc) => (
                <Link
                  key={calc.id}
                  href={
                    calc.path
                      ? `/${resolvedParams.lang}/${resolvedParams.country}${calc.path}`
                      : `/${resolvedParams.lang}/${resolvedParams.country}/calculator/${calc.id}`
                  }
                  className="group"
                >
                  <div className="bg-white border border-border rounded-lg p-4 hover:border-accent hover:shadow-lg transition-all h-full flex flex-col">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                          {t(`calculatorNames.${calc.id}`, {
                            defaultValue: calc.name,
                          })}
                        </h3>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">
                          {t("category.uses", { count: calc.uses })}
                        </p>
                      </div>
                    </div>
                    <p className="text-muted-foreground text-xs flex-grow mb-3">
                      {t(`calculatorDescriptions.${calc.id}`, {
                        defaultValue: calc.description,
                      })}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-accent font-medium text-xs group-hover:gap-2 transition-all">
                      <span>{t("category.open")}</span>
                      <Zap size={14} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                {t("category.noCalculators")}
              </p>
              <Link
                href={`/${resolvedParams.lang}/${resolvedParams.country}/`}
                className="text-accent font-medium hover:underline"
              >
                {t("category.browseOtherCategories")}
              </Link>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
