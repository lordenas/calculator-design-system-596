import { NextResponse } from "next/server";
import type { CurrencyRatesResponse } from "@shared/api";

const CBR_DAILY_JSON = "https://www.cbr-xml-daily.ru/daily_json.js";

/** Коды валют ЦБ (CharCode) и соответствующий ключ в ответе. */
const CBR_CODES = ["USD", "EUR", "CNY", "JPY", "KRW"] as const;

interface CbrValuteItem {
  CharCode: string;
  Nominal: number;
  Value: number;
}

interface CbrDailyJson {
  Date?: string;
  Valute?: Record<string, CbrValuteItem>;
}

export const dynamic = "force-dynamic";

function buildRates(valute: Record<string, CbrValuteItem> | undefined): Record<string, number> {
  const rates: Record<string, number> = { RUB: 1 };
  if (!valute) return rates;
  for (const code of CBR_CODES) {
    const item = valute[code];
    if (item && typeof item.Nominal === "number" && typeof item.Value === "number" && item.Nominal > 0) {
      rates[code] = item.Value / item.Nominal;
    }
  }
  return rates;
}

export async function GET() {
  try {
    const res = await fetch(CBR_DAILY_JSON, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`CBR responded with ${res.status}`);
    }
    const data = (await res.json()) as CbrDailyJson;
    const rates = buildRates(data.Valute);
    const response: CurrencyRatesResponse = {
      date: data.Date,
      rates,
    };
    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.error("currency-rates API:", err);
    return NextResponse.json(
      { error: "Currency rates unavailable" },
      { status: 503 }
    );
  }
}
