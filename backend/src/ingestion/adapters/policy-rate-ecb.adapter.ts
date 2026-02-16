import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PolicyRateSeries } from "../../entities/policy-rate-series.entity";
import { DataSourceRef } from "../../entities/data-source.entity";

const ECB_SOURCE_ID = "ecb-key-rate";
const TIMEZONE = "Europe/Brussels";
/** ECB Main refinancing rate (SDMX key); alternative: FM.B.U2.EUR.4F.KR.MRR_FR.LEV */
const ECB_URL =
  "https://sdw-wsrest.ecb.europa.eu/service/data/ECB,FM.B.U2.EUR.4F.KR.MRR_FR.LEV?format=jsondata&startPeriod=1999";

interface EcbRate {
  date: string;
  value: number;
}

@Injectable()
export class PolicyRateEcbAdapter {
  constructor(
    @InjectRepository(PolicyRateSeries)
    private readonly repo: Repository<PolicyRateSeries>,
    @InjectRepository(DataSourceRef)
    private readonly sourceRepo: Repository<DataSourceRef>,
  ) {}

  async ingest(country: string): Promise<{ ingested: number }> {
    await this.ensureSourceExists();
    const rates = await this.fetchEcbRates();
    if (!rates.length) return { ingested: 0 };
    const revision = `ecb-${Date.now()}`;
    const ingestedAt = new Date();
    for (const r of rates) {
      await this.repo.upsert(
        {
          country,
          date: r.date,
          rate: r.value,
          sourceId: ECB_SOURCE_ID,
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
      where: { id: ECB_SOURCE_ID },
    });
    if (!existing) {
      await this.sourceRepo.save({
        id: ECB_SOURCE_ID,
        name: "ECB Main Refinancing Rate",
        url: "https://sdw-wsrest.ecb.europa.eu/",
        updatePolicy: "daily",
      });
    }
  }

  private async fetchEcbRates(): Promise<EcbRate[]> {
    const res = await fetch(ECB_URL, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      dataSets?: Array<{
        series?: Record<
          string,
          { observations?: Record<string, [string][]> }
        >;
      }>;
      structure?: { dimensions?: { observation?: Array<{ values?: Array<{ id: string; name: string }> }> } };
    };
    const rates: EcbRate[] = [];
    const ds = json.dataSets?.[0];
    if (!ds?.series) return rates;
    const seriesKey = Object.keys(ds.series)[0];
    const obs = ds.series[seriesKey]?.observations;
    if (!obs) return rates;
    const periodToDate = (p: string) => {
      if (p.length === 7) return `${p}-01`;
      return p;
    };
    for (const [period, arr] of Object.entries(obs)) {
      const raw = arr?.[0];
      const value = parseFloat(Array.isArray(raw) ? raw[0] ?? "" : String(raw ?? ""));
      if (!Number.isNaN(value)) rates.push({ date: periodToDate(period), value });
    }
    return rates.sort((a, b) => a.date.localeCompare(b.date));
  }
}
