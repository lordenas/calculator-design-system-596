import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PolicyRateSeries } from "../../entities/policy-rate-series.entity";
import { DataSourceRef } from "../../entities/data-source.entity";

const WB_SOURCE_ID = "worldbank-rinr";
const TIMEZONE = "UTC";
/** World Bank: Real interest rate (%) — yearly. Used for countries without CBR/ECB/FRED. */
const WB_INDICATOR = "FR.INR.RINR";
const WB_BASE = "https://api.worldbank.org/v2";

/** App country code (lowercase) -> World Bank ISO2 country code */
export const APP_TO_WB_ISO2: Record<string, string> = {
  ru: "RU",
  us: "US",
  uk: "GB",
  de: "DE",
  fr: "FR",
  pl: "PL",
  ua: "UA",
  es: "ES",
  nl: "NL",
  se: "SE",
  kz: "KZ",
  br: "BR",
  in: "IN",
  by: "BY",
  uz: "UZ",
  eg: "EG",
  ae: "AE",
  sa: "SA",
  qa: "QA",
  iran: "IR",
};

interface WbRow {
  date: string;
  value: number | null;
}

@Injectable()
export class PolicyRateWorldBankAdapter {
  constructor(
    @InjectRepository(PolicyRateSeries)
    private readonly repo: Repository<PolicyRateSeries>,
    @InjectRepository(DataSourceRef)
    private readonly sourceRepo: Repository<DataSourceRef>,
  ) {}

  async ingest(country: string): Promise<{ ingested: number }> {
    await this.ensureSourceExists();
    const wbCode = APP_TO_WB_ISO2[country.toLowerCase()];
    if (!wbCode) return { ingested: 0 };
    const rates = await this.fetchRates(wbCode);
    if (!rates.length) return { ingested: 0 };
    const revision = `worldbank-rinr-${Date.now()}`;
    const ingestedAt = new Date();
    for (const r of rates) {
      await this.repo.upsert(
        {
          country,
          date: r.date,
          rate: r.value,
          sourceId: WB_SOURCE_ID,
          timezone: TIMEZONE,
          revision,
          ingestedAt,
          rawPayloadHash: null,
        },
        { conflictPaths: ["country", "date"] },
      );
    }
    return { ingested: rates.length };
  }

  private async ensureSourceExists(): Promise<void> {
    const existing = await this.sourceRepo.findOne({
      where: { id: WB_SOURCE_ID },
    });
    if (!existing) {
      await this.sourceRepo.save({
        id: WB_SOURCE_ID,
        name: "World Bank Real Interest Rate (FR.INR.RINR)",
        url: `${WB_BASE}/indicator/${WB_INDICATOR}`,
        updatePolicy: "yearly",
      });
    }
  }

  private async fetchRates(wbCountryCode: string): Promise<Array<{ date: string; value: number }>> {
    const out: Array<{ date: string; value: number }> = [];
    let page = 1;
    let hasMore = true;
    while (hasMore) {
      const url = `${WB_BASE}/country/${wbCountryCode}/indicator/${WB_INDICATOR}?format=json&per_page=100&page=${page}`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(15000),
        headers: { "User-Agent": "Calcify-Backend/1.0" },
      });
      if (!res.ok) return out;
      const arr = (await res.json()) as [{ pages?: number }, WbRow[] | null];
      const [meta, data] = arr;
      if (!Array.isArray(data) || data.length === 0) break;
      for (const row of data) {
        if (row.value != null && !Number.isNaN(Number(row.value))) {
          const year = String(row.date);
          if (/^\d{4}$/.test(year)) {
            out.push({ date: `${year}-01-01`, value: Number(row.value) });
          }
        }
      }
      hasMore = page < (meta?.pages ?? 1);
      page += 1;
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
}
