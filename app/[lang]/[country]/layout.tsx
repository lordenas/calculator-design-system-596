import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { I18nProvider } from "@/components/I18nProvider";
import { HtmlLangSetter } from "@/components/HtmlLangSetter";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { getI18nResources } from "./i18n";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ lang: string; country: string }>;
};

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country)
  ) {
    notFound();
  }

  const resources = await getI18nResources(resolvedParams.lang);

  return (
    <I18nProvider language={resolvedParams.lang} resources={resources}>
      <HtmlLangSetter language={resolvedParams.lang} />
      {children}
    </I18nProvider>
  );
}
