import { Controller, Get, Query } from "@nestjs/common";
import { InflationService } from "./inflation.service";
import type { InflationResponse, ApiMeta } from "@shared/backend-api-v1";

@Controller("inflation")
export class InflationController {
  constructor(private readonly inflationService: InflationService) {}

  @Get()
  async getInflation(
    @Query("country") country: string,
    @Query("from") from: string,
    @Query("to") to: string,
  ): Promise<InflationResponse> {
    const result = await this.inflationService.getInflation(country, from, to);
    const meta: ApiMeta = {
      source: result.sourceName ?? "internal",
      timezone: "UTC",
      revision: result.revision ?? undefined,
      asOf: result.asOf,
      stale: result.stale,
    };
    return {
      country: result.country,
      data: result.data,
      meta,
    };
  }
}
