/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/** Курсы валют к RUB (1 единица валюты = rate рублей). Ответ /api/currency-rates. */
export interface CurrencyRatesResponse {
  /** Дата курсов (ISO строка с сервера ЦБ). */
  date?: string;
  /** Курсы по коду валюты. RUB всегда 1. */
  rates: Record<string, number>;
}
