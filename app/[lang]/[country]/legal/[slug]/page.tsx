import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StructuredData } from "../../../../components/StructuredData";
import { getServerTranslation } from "../../i18n";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const legalSlugs = ["privacy", "terms", "disclaimer", "contact"] as const;
type LegalSlug = (typeof legalSlugs)[number];

type PageProps = {
  params: Promise<{ lang: string; country: string; slug: string }>;
};

const isLegalSlug = (slug: string): slug is LegalSlug =>
  legalSlugs.includes(slug as LegalSlug);

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isLegalSlug(resolvedParams.slug)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const title = t(`legal.${resolvedParams.slug}.title`);

  return {
    title,
    description: t(`legal.${resolvedParams.slug}.description`),
    alternates: {
      canonical: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/legal/${resolvedParams.slug}`,
    },
  };
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isLegalSlug(resolvedParams.slug)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const title = t(`legal.${resolvedParams.slug}.title`);
  const description = t(`legal.${resolvedParams.slug}.description`);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/legal/${resolvedParams.slug}`,
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <StructuredData data={structuredData} />
      <Header />
      <main id="main-content" className="flex-grow px-4 md:px-6 py-12">
        <div className="container max-w-4xl mx-auto">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
            {title}
          </h1>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            {description}
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
