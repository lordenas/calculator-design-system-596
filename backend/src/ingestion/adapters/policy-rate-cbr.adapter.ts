import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PolicyRateSeries } from "../../entities/policy-rate-series.entity";
import { DataSourceRef } from "../../entities/data-source.entity";

const CBR_SOURCE_ID = "cbr-key-rate";
/** Страница ключевой ставки ЦБ РФ (таблица «Дата / Ставка»), не курс валют */
const CBR_KEYRATE_URL =
  "https://www.cbr.ru/hd_base/KeyRate/?UniDbQuery.Posted=True&UniDbQuery.From=01.01.2013&UniDbQuery.To=31.12.2030";
const TIMEZONE = "Europe/Moscow";

interface CbrKeyRate {
  date: string; // YYYY-MM-DD
  value: number;
}

@Injectable()
export class PolicyRateCbrAdapter {
  constructor(
    @InjectRepository(PolicyRateSeries)
    private readonly repo: Repository<PolicyRateSeries>,
    @InjectRepository(DataSourceRef)
    private readonly sourceRepo: Repository<DataSourceRef>,
  ) {}

  async ingest(country: string): Promise<{ ingested: number }> {
    await this.ensureSourceExists();
    const rates = await this.fetchKeyRates();
    if (!rates.length) return { ingested: 0 };
    const revision = `cbr-keyrate-${Date.now()}`;
    const ingestedAt = new Date();
    for (const r of rates) {
      await this.repo.upsert(
        {
          country,
          date: r.date,
          rate: r.value,
          sourceId: CBR_SOURCE_ID,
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
      where: { id: CBR_SOURCE_ID },
    });
    if (!existing) {
      await this.sourceRepo.save({
        id: CBR_SOURCE_ID,
        name: "CBR Key Rate (KeyRate page)",
        url: "https://www.cbr.ru/hd_base/KeyRate/",
        updatePolicy: "daily",
      });
    }
  }

  private async fetchKeyRates(): Promise<CbrKeyRate[]> {
    const res = await fetch(CBR_KEYRATE_URL, {
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "Calcify-Backend/1.0" },
    });
    if (!res.ok) throw new Error(`CBR KeyRate page error: ${res.status}`);
    const html = await res.text();
    const rates = this.parseKeyRateTable(html);
    return rates.sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Парсит таблицу «Дата | Ставка» со страницы KeyRate.
   * Поддерживает HTML <table class="data"> ... <td>dd.mm.yyyy</td><td>rate</td> ...
   * и варианты с пробелами/переносами.
   */
  private parseKeyRateTable(html: string): CbrKeyRate[] {
    const rates: CbrKeyRate[] = [];
    // Пары <td>дата</td><td>ставка</td> (дата dd.mm.yyyy, ставка с запятой)
    const rowRe =
      /<td[^>]*>\s*(\d{2}\.\d{2}\.\d{4})\s*<\/td>\s*<td[^>]*>\s*([\d,]+)\s*<\/td>/gi;
    let m: RegExpExecArray | null;
    while ((m = rowRe.exec(html)) !== null) {
      const [, dateStr, rateStr] = m;
      const value = parseFloat(rateStr.replace(",", "."));
      if (!Number.isNaN(value) && dateStr) {
        const [d, mo, y] = dateStr.split(".");
        rates.push({ date: `${y}-${mo}-${d}`, value });
      }
    }
    return rates;
  }
}
