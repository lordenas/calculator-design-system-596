import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, Between } from "typeorm";
import { FxRateSeries } from "../entities/fx-rate-series.entity";
import type { FxRatePoint } from "@shared/backend-api-v1";

@Injectable()
export class FxService {
  constructor(
    @InjectRepository(FxRateSeries)
    private readonly repo: Repository<FxRateSeries>,
  ) {}

  async getRates(
    base: string,
    quote: string,
    from: string,
    to: string,
  ): Promise<{
    base: string;
    quote: string;
    rates: FxRatePoint[];
    sourceName?: string;
    timezone: string;
    revision?: string;
    asOf: string;
    stale?: boolean;
  }> {
    const rows = await this.repo.find({
      where: { base, quote, date: Between(from, to) },
      order: { date: "ASC" },
      relations: ["source"],
      take: 5000,
    });
    const rates: FxRatePoint[] = rows.map((r) => ({
      date: r.date,
      value: Number(r.value),
    }));
    const sourceName = rows[0]?.source?.name;
    const timezone = rows[0]?.timezone ?? "UTC";
    const revision = rows[0]?.revision ?? undefined;
    const asOf =
      rows.length > 0
        ? (rows[rows.length - 1]?.ingestedAt ?? new Date()).toISOString()
        : new Date().toISOString();
    return {
      base,
      quote,
      rates,
      sourceName,
      timezone,
      revision,
      asOf,
    };
  }
}
