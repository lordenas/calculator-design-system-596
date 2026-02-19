/**
 * Centralized client for Calcify backend API v1.
 * When NEXT_PUBLIC_BACKEND_URL is set, requests go to the backend; otherwise fallback to Next.js /api routes.
 */

import type { KeyRateEntry } from "@shared/peni";
import type { InflationApiResponse } from "@shared/inflation";
import type { PolicyRateResponse } from "@shared/backend-api-v1";
import type { CurrencyRatesResponse } from "@shared/api";

function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    return (process.env.NEXT_PUBLIC_BACKEND_URL ?? "").replace(/\/$/, "");
  }
  return (process.env.NEXT_PUBLIC_BACKEND_URL ?? "").replace(/\/$/, "");
}

/** Key rate: backend returns PolicyRateResponse; we expose { rates, updatedAt } for backward compatibility with KeyRateApiResponse */
export async function fetchKeyRate(): Promise<{
  rates: KeyRateEntry[];
  updatedAt?: string;
}> {
  const base = getBaseUrl();
  if (base) {
    const from = "2013-01-01";
    const to = new Date().getFullYear() + 2 + "-12-31";
    const res = await fetch(
      `${base}/v1/rates/policy?country=ru&from=${from}&to=${to}`,
    );
    if (!res.ok) throw new Error("Failed to load key rate");
    const data = (await res.json()) as PolicyRateResponse;
    return {
      rates: data.rates ?? [],
      updatedAt: data.meta?.asOf,
    };
  }
  const res = await fetch("/api/key-rate");
  if (!res.ok) throw new Error("Failed to load key rate");
  const data = (await res.json()) as { rates?: KeyRateEntry[]; updatedAt?: string };
  return {
    rates: data.rates ?? [],
    updatedAt: data.updatedAt,
  };
}

/** Inflation: backend returns InflationResponse { country, data, meta }; we expose { data } for InflationApiResponse */
export async function fetchInflation(
  country: string,
): Promise<InflationApiResponse> {
  const base = getBaseUrl();
  if (base) {
    const currentYear = new Date().getFullYear();
    const from = "1991-01";
    const to = `${currentYear}-12`;
    const res = await fetch(
      `${base}/v1/inflation?country=${country}&from=${from}&to=${to}`,
    );
    if (!res.ok) {
      return { data: {}, error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as { country: string; data: Record<string, number>; meta?: unknown };
    return { data: json.data ?? {} };
  }
  const res = await fetch(`/api/inflation?country=${country}`);
  const json = (await res.json()) as InflationApiResponse;
  return json;
}

/** Курсы валют к RUB (ЦБ РФ). Для растаможки и других калькуляторов с валютой. */
export async function fetchCurrencyRates(): Promise<CurrencyRatesResponse> {
  const res = await fetch("/api/currency-rates", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load currency rates");
  return res.json() as Promise<CurrencyRatesResponse>;
}
