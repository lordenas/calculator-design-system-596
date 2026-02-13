import { Injectable } from "@nestjs/common";
import { CalendarService } from "../calendar/calendar.service";
import type { DayCountComputeRequest, DayCountConvention } from "@shared/backend-api-v1";
import { differenceInDays, parseISO, getDate } from "date-fns";

@Injectable()
export class DayCountService {
  constructor(private readonly calendarService: CalendarService) {}

  async compute(
    req: DayCountComputeRequest,
  ): Promise<{
    from: string;
    to: string;
    convention: DayCountConvention;
    days: number;
    denominator?: number;
    sourceName?: string;
    timezone: string;
  }> {
    const from = parseISO(req.from);
    const to = parseISO(req.to);
    const country = req.country ?? "ru";
    let days: number;
    let denominator: number | undefined;
    let sourceName: string | undefined;
    let timezone = "UTC";

    switch (req.convention) {
      case "ACT/365F":
        days = Math.abs(differenceInDays(to, from));
        denominator = 365;
        break;
      case "ACT/360":
        days = Math.abs(differenceInDays(to, from));
        denominator = 360;
        break;
      case "30E/360": {
        const d1 = from;
        const d2 = to;
        const day1 = Math.min(getDate(d1), 30);
        const day2 = Math.min(getDate(d2), 30);
        const m1 = d1.getMonth() + 1;
        const m2 = d2.getMonth() + 1;
        const y1 = d1.getFullYear();
        const y2 = d2.getFullYear();
        days =
          360 * (y2 - y1) + 30 * (m2 - m1) + (day2 - day1);
        denominator = 360;
        break;
      }
      case "business-days": {
        const result = await this.calendarService.getBusinessDays(
          country,
          req.from,
          req.to,
        );
        days = result.totalDays;
        sourceName = result.sourceName;
        timezone = result.timezone;
        break;
      }
      default:
        days = Math.abs(differenceInDays(to, from));
        denominator = 365;
    }

    return {
      from: req.from,
      to: req.to,
      convention: req.convention,
      days,
      denominator,
      sourceName,
      timezone,
    };
  }
}
