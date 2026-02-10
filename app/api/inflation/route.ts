import { NextRequest, NextResponse } from "next/server";
import type { InflationApiResponse, InflationData } from "@shared/inflation";

const COUNTRY_TO_ISO2: Record<string, string> = {
  global: "WLD",
  us: "US",
  uk: "GB",
  de: "DE",
  fr: "FR",
  ru: "RU",
  iran: "IR",
  pl: "PL",
  ua: "UA",
  es: "ES",
  kz: "KZ",
  br: "BR",
  in: "IN",
  by: "BY",
  uz: "UZ",
  eg: "EG",
  ae: "AE",
  sa: "SA",
  qa: "QA",
  nl: "NL",
  se: "SE",
};

/** IMF DataMapper uses ISO3. Used only to fill gaps (no IMF for global). */
const COUNTRY_TO_ISO3: Record<string, string | null> = {
  global: null,
  us: "USA",
  uk: "GBR",
  de: "DEU",
  fr: "FRA",
  ru: "RUS",
  iran: "IRN",
  pl: "POL",
  ua: "UKR",
  es: "ESP",
  kz: "KAZ",
  br: "BRA",
  in: "IND",
  by: "BLR",
  uz: "UZB",
  eg: "EGY",
  ae: "ARE",
  sa: "SAU",
  qa: "QAT",
  nl: "NLD",
  se: "SWE",
};

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const cache = new Map<
  string,
  { data: InflationData; expiresAt: number }
>();

async function fetchWorldBankInflation(iso2: string): Promise<InflationData> {
  const currentYear = new Date().getFullYear();
  const url = `https://api.worldbank.org/v2/country/${iso2}/indicator/FP.CPI.TOTL.ZG?format=json&per_page=500&date=1991:${currentYear}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) {
    throw new Error(`World Bank API error: ${res.status}`);
  }
  const raw = (await res.json()) as [unknown, Array<{ date: string; value: number | null }>];
  const rows = Array.isArray(raw) && raw[1] ? raw[1] : [];
  const data: InflationData = {};
  for (const row of rows) {
    if (row.date && row.value != null && !Number.isNaN(Number(row.value))) {
      data[row.date] = Number(row.value);
    }
  }
  return data;
}

/** IMF World Economic Outlook: inflation rate, average consumer prices (annual %). Fills gaps where World Bank has no data. */
async function fetchIMFInflation(iso3: string): Promise<InflationData> {
  const url = `https://www.imf.org/external/datamapper/api/v1/PCPIPCH/${iso3}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) {
    throw new Error(`IMF API error: ${res.status}`);
  }
  const json = (await res.json()) as {
    values?: { PCPIPCH?: Record<string, Record<string, number>> };
  };
  const countryData = json.values?.PCPIPCH?.[iso3];
  const data: InflationData = {};
  if (countryData && typeof countryData === "object") {
    for (const [year, value] of Object.entries(countryData)) {
      if (year && typeof value === "number" && !Number.isNaN(value)) {
        data[year] = value;
      }
    }
  }
  return data;
}

/** Prefer World Bank; fill missing years from IMF. */
function mergeInflationData(primary: InflationData, fallback: InflationData): InflationData {
  const merged: InflationData = { ...primary };
  for (const [year, value] of Object.entries(fallback)) {
    if (merged[year] == null) {
      merged[year] = value;
    }
  }
  return merged;
}

export async function GET(request: NextRequest) {
  const country = request.nextUrl.searchParams.get("country")?.toLowerCase() ?? "global";
  const iso2 = COUNTRY_TO_ISO2[country];
  if (!iso2) {
    const supported = Object.keys(COUNTRY_TO_ISO2).join(", ");
    const response: InflationApiResponse = {
      data: {},
      error: `Unsupported country: ${country}. Use one of: ${supported}`,
    };
    return NextResponse.json(response, { status: 400 });
  }

  const now = Date.now();
  const cached = cache.get(iso2);
  if (cached && cached.expiresAt > now) {
    return NextResponse.json({ data: cached.data });
  }

  try {
    let data = await fetchWorldBankInflation(iso2);

    const iso3 = COUNTRY_TO_ISO3[country];
    if (iso3) {
      try {
        const imfData = await fetchIMFInflation(iso3);
        data = mergeInflationData(data, imfData);
      } catch {
        // Keep World Bank data only if IMF fails
      }
    }

    cache.set(iso2, { data, expiresAt: now + CACHE_TTL_MS });
    return NextResponse.json({ data });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to fetch inflation data";
    const response: InflationApiResponse = { data: {}, error: message };
    return NextResponse.json(response, { status: 502 });
  }
}
