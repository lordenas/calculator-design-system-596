import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, Between } from "typeorm";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import type { Cache } from "cache-manager";
import { PolicyRateSeries } from "../entities/policy-rate-series.entity";
import type { PolicyRatePoint } from "@shared/backend-api-v1";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

@Injectable()
export class PolicyRateService {
  constructor(
    @InjectRepository(PolicyRateSeries)
    private readonly repo: Repository<PolicyRateSeries>,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  private compressToRateChangePoints(rates: PolicyRatePoint[]): PolicyRatePoint[] {
    if (rates.length <= 1) return rates;

    const compact: PolicyRatePoint[] = [];
    let prevValue: number | null = null;

    for (const point of rates) {
      if (prevValue === null || point.value !== prevValue) {
        compact.push(point);
        prevValue = point.value;
      }
    }

    return compact;
  }

  async getRates(
    country: string,
    from: string,
    to: string,
  ): Promise<{
    country: string;
    rates: PolicyRatePoint[];
    sourceName?: string;
    timezone: string;
    revision?: string;
    asOf: string;
    stale?: boolean;
  }> {
    const cacheKey = `policy-rate:${country}:${from}:${to}`;
    const cached = await this.cache.get<{
      country: string;
      rates: PolicyRatePoint[];
      sourceName?: string;
      timezone: string;
      revision?: string;
      asOf: string;
      stale?: boolean;
    }>(cacheKey);
    if (cached) return cached;

    const rows = await this.repo.find({
      where: { country, date: Between(from, to) },
      order: { date: "ASC" },
      relations: ["source"],
      take: 5000,
    });
    const rawRates: PolicyRatePoint[] = rows.map((r) => ({
      date: r.date,
      value: Number(r.rate),
    }));
    // В БД может храниться ежедневный ряд с повторяющимся значением ставки.
    // Для калькуляторов отдаем только точки изменения ключевой ставки.
    const rates = this.compressToRateChangePoints(rawRates);
    const sourceName = rows[0]?.source?.name;
    const timezone = rows[0]?.timezone ?? "Europe/Moscow";
    const revision = rows[0]?.revision ?? undefined;
    const asOf =
      rows.length > 0
        ? (rows[rows.length - 1]?.ingestedAt ?? new Date()).toISOString()
        : new Date().toISOString();
    const result = {
      country,
      rates,
      sourceName,
      timezone,
      revision,
      asOf,
    };
    await this.cache.set(cacheKey, result, CACHE_TTL_MS);
    return result;
  }
}
