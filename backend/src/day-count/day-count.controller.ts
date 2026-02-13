import { Controller, Post, Body } from "@nestjs/common";
import { DayCountService } from "./day-count.service";
import { DayCountComputeDto } from "./dto/day-count-compute.dto";
import type { DayCountComputeResponse, ApiMeta } from "@shared/backend-api-v1";

@Controller("day-count")
export class DayCountController {
  constructor(private readonly dayCountService: DayCountService) {}

  @Post("compute")
  async compute(
    @Body() body: DayCountComputeDto,
  ): Promise<DayCountComputeResponse> {
    const result = await this.dayCountService.compute(body);
    const meta: ApiMeta = {
      source: result.sourceName ?? "internal",
      timezone: result.timezone,
      asOf: new Date().toISOString(),
    };
    return {
      from: result.from,
      to: result.to,
      convention: result.convention,
      days: result.days,
      denominator: result.denominator,
      meta,
    };
  }
}
