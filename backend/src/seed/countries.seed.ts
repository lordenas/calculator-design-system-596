/**
 * Справочник стран для бэкенда (iso2, iso3, timezone, currency).
 * Совпадает с supportedCountries из фронта; при добавлении новых стран — добавить сюда и при необходимости адаптеры ingestion.
 */
export const COUNTRY_SEED: Array<{
  code: string;
  iso3: string | null;
  timezone: string;
  currency: string;
  active: boolean;
}> = [
  { code: "ru", iso3: "RUS", timezone: "Europe/Moscow", currency: "RUB", active: true },
  { code: "us", iso3: "USA", timezone: "America/New_York", currency: "USD", active: true },
  { code: "uk", iso3: "GBR", timezone: "Europe/London", currency: "GBP", active: true },
  { code: "de", iso3: "DEU", timezone: "Europe/Berlin", currency: "EUR", active: true },
  { code: "fr", iso3: "FRA", timezone: "Europe/Paris", currency: "EUR", active: true },
  { code: "pl", iso3: "POL", timezone: "Europe/Warsaw", currency: "PLN", active: true },
  { code: "ua", iso3: "UKR", timezone: "Europe/Kyiv", currency: "UAH", active: true },
  { code: "es", iso3: "ESP", timezone: "Europe/Madrid", currency: "EUR", active: true },
  { code: "nl", iso3: "NLD", timezone: "Europe/Amsterdam", currency: "EUR", active: true },
  { code: "se", iso3: "SWE", timezone: "Europe/Stockholm", currency: "SEK", active: true },
  { code: "kz", iso3: "KAZ", timezone: "Asia/Almaty", currency: "KZT", active: true },
  { code: "br", iso3: "BRA", timezone: "America/Sao_Paulo", currency: "BRL", active: true },
  { code: "in", iso3: "IND", timezone: "Asia/Kolkata", currency: "INR", active: true },
  { code: "by", iso3: "BLR", timezone: "Europe/Minsk", currency: "BYN", active: true },
  { code: "uz", iso3: "UZB", timezone: "Asia/Tashkent", currency: "UZS", active: true },
  { code: "eg", iso3: "EGY", timezone: "Africa/Cairo", currency: "EGP", active: true },
  { code: "ae", iso3: "ARE", timezone: "Asia/Dubai", currency: "AED", active: true },
  { code: "sa", iso3: "SAU", timezone: "Asia/Riyadh", currency: "SAR", active: true },
  { code: "qa", iso3: "QAT", timezone: "Asia/Qatar", currency: "QAR", active: true },
  { code: "iran", iso3: "IRN", timezone: "Asia/Tehran", currency: "IRR", active: true },
];
