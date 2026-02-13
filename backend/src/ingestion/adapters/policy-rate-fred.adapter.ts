import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PolicyRateSeries } from "../../entities/policy-rate-series.entity";
import { DataSourceRef } from "../../entities/data-source.entity";

const FRED_SOURCE_ID = "fred-fedfunds";
const TIMEZONE = "America/New_York";
const FRED_SERIES = "EFFR";

interface FredRate {
  date: string;
  value: number;
}

@Injectable()
export class PolicyRateFredAdapter {
  constructor(
    @InjectRepository(PolicyRateSeries)
    private readonly repo: Repository<PolicyRateSeries>,
    @InjectRepository(DataSourceRef)
    private readonly sourceRepo: Repository<DataSourceRef>,
    private readonly config: ConfigService,
  ) {}

  async ingest(country: string): Promise<{ ingested: number }> {
    const apiKey = this.config.get("FRED_API_KEY");
    if (!apiKey) return { ingested: 0 };
    await this.ensureSourceExists();
    const rates = await this.fetchFredRates(apiKey);
    if (!rates.length) return { ingested: 0 };
    const revision = `fred-${Date.now()}`;
    const ingestedAt = new Date();
    for (const r of rates) {
      await this.repo.upsert(
        {
          country,
          date: r.date,
          rate: r.value,
          sourceId: FRED_SOURCE_ID,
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
      where: { id: FRED_SOURCE_ID },
    });
    if (!existing) {
      await this.sourceRepo.save({
        id: FRED_SOURCE_ID,
        name: "FRED Effective Federal Funds Rate",
        url: "https://fred.stlouisfed.org/docs/api/fred/",
        updatePolicy: "daily",
      });
    }
  }

  private async fetchFredRates(apiKey: string): Promise<FredRate[]> {
    const url = new URL("https://api.stlouisfed.org/fred/series/observations");
    url.searchParams.set("series_id", FRED_SERIES);
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("file_type", "json");
    url.searchParams.set("observation_start", "2000-01-01");
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      observations?: Array<{ date: string; value: string }>;
    };
    const rates: FredRate[] = [];
    for (const o of json.observations ?? []) {
      const value = parseFloat(o.value);
      if (!Number.isNaN(value) && o.date) rates.push({ date: o.date, value });
    }
    return rates.sort((a, b) => a.date.localeCompare(b.date));
  }
}
