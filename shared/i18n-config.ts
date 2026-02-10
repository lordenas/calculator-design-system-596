export const supportedLanguages = [
  "en",
  "ru",
  "fr",
  "de",
  "ar",
  "pes",
  "pl",
  "uk",
  "es",
  "pt",
  "nl",
  "sv",
] as const;

export const supportedCountries = [
  "global",
  "ru",
  "us",
  "uk",
  "de",
  "fr",
  "iran",
  "pl",
  "ua",
  "es",
  "kz",
  "br",
  "in",
  "by",
  "uz",
  "eg",
  "ae",
  "sa",
  "qa",
  "nl",
  "se",
] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];
export type SupportedCountry = (typeof supportedCountries)[number];

export const defaultLanguage: SupportedLanguage = "en";
export const defaultCountry: SupportedCountry = "global";

export const i18nNamespaces = ["common"] as const;
export type I18nNamespace = (typeof i18nNamespaces)[number];

export const isSupportedLanguage = (
  value: string,
): value is SupportedLanguage =>
  supportedLanguages.includes(value as SupportedLanguage);

export const isSupportedCountry = (value: string): value is SupportedCountry =>
  supportedCountries.includes(value as SupportedCountry);
