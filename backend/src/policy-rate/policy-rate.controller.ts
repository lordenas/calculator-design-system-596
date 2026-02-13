import { Controller, Get, Query } from "@nestjs/common";
import { PolicyRateService } from "./policy-rate.service";
import type { PolicyRateResponse, ApiMeta } from "@shared/backend-api-v1";

@Controller("rates/policy")
export class PolicyRateController {
  constructor(private readonly policyRateService: PolicyRateService) {}

  @Get()
  async getRates(
    @Query("country") country: string,
    @Query("from") from: string,
    @Query("to") to: string,
  ): Promise<PolicyRateResponse> {
    const result = await this.policyRateService.getRates(country, from, to);
    const meta: ApiMeta = {
      source: result.sourceName ?? "internal",
      timezone: result.timezone,
      revision: result.revision ?? undefined,
      asOf: result.asOf,
      stale: result.stale,
    };
    return {
      country: result.country,
      rates: result.rates,
      meta,
    };
  }
}
