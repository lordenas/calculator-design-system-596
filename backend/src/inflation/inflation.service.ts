import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { InflationSeries } from "../entities/inflation-series.entity";

@Injectable()
export class InflationService {
  constructor(
    @InjectRepository(InflationSeries)
    private readonly repo: Repository<InflationSeries>,
  ) {}

  async getInflation(
    country: string,
    from: string,
    to: string,
  ): Promise<{
    country: string;
    data: Record<string, number>;
    sourceName?: string;
    revision?: string;
    asOf: string;
    stale?: boolean;
  }> {
    const rows = await this.repo.find({
      where: { country },
      order: { periodMonth: "ASC" },
      relations: ["source"],
      take: 500,
    });
    const data: Record<string, number> = {};
    for (const r of rows) {
      if (r.periodMonth >= from && r.periodMonth <= to) {
        data[r.periodMonth] = Number(r.value);
      }
    }
    const sourceName = rows[0]?.source?.name;
    const revision = rows[0]?.revision ?? undefined;
    const asOf =
      rows.length > 0
        ? (rows[rows.length - 1]?.ingestedAt ?? new Date()).toISOString()
        : new Date().toISOString();
    return {
      country,
      data,
      sourceName,
      revision,
      asOf,
    };
  }
}
