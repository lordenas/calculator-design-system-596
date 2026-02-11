import { supportedLanguages } from "@shared/i18n-config";

/**
 * Builds alternates.languages for metadata (hreflang).
 * One URL per supported language plus "x-default" for the default language.
 */
export function buildAlternateLanguages(
  siteUrl: string,
  pathSegment: string,
  country: string,
  currentLang: string,
): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const lang of supportedLanguages) {
    const url = pathSegment
      ? `${siteUrl}/${lang}/${country}/${pathSegment}`
      : `${siteUrl}/${lang}/${country}`;
    languages[lang] = url;
  }
  const defaultUrl = pathSegment
    ? `${siteUrl}/${currentLang}/${country}/${pathSegment}`
    : `${siteUrl}/${currentLang}/${country}`;
  languages["x-default"] = defaultUrl;
  return languages;
}
