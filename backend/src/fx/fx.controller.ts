import { Controller, Get, Query } from "@nestjs/common";
import { FxService } from "./fx.service";
import type { FxRatesResponse, ApiMeta } from "@shared/backend-api-v1";

@Controller("fx")
export class FxController {
  constructor(private readonly fxService: FxService) {}

  @Get("rates")
  async getRates(
    @Query("base") base: string,
    @Query("quote") quote: string,
    @Query("from") from: string,
    @Query("to") to: string,
  ): Promise<FxRatesResponse> {
    const result = await this.fxService.getRates(base, quote, from, to);
    const meta: ApiMeta = {
      source: result.sourceName ?? "internal",
      timezone: result.timezone,
      revision: result.revision ?? undefined,
      asOf: result.asOf,
      stale: result.stale,
    };
    return {
      base: result.base,
      quote: result.quote,
      rates: result.rates,
      meta,
    };
  }
}
