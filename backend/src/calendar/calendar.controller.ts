import { Controller, Get, Query } from "@nestjs/common";
import { CalendarService } from "./calendar.service";
import type {
  CalendarDayResponse,
  BusinessDaysResponse,
  ApiMeta,
} from "@shared/backend-api-v1";

@Controller("calendar")
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get("day")
  async getDay(
    @Query("country") country: string,
    @Query("date") date: string,
  ): Promise<CalendarDayResponse> {
    const result = await this.calendarService.getDay(country, date);
    const meta: ApiMeta = {
      source: result.sourceName ?? "internal",
      timezone: result.timezone,
      asOf: new Date().toISOString(),
    };
    return {
      country: result.country,
      date: result.date,
      isWorkday: result.isWorkday,
      isHoliday: result.isHoliday,
      holidayName: result.holidayName,
      meta,
    };
  }

  @Get("business-days")
  async getBusinessDays(
    @Query("country") country: string,
    @Query("from") from: string,
    @Query("to") to: string,
  ): Promise<BusinessDaysResponse> {
    const result = await this.calendarService.getBusinessDays(country, from, to);
    const meta: ApiMeta = {
      source: result.sourceName ?? "internal",
      timezone: result.timezone,
      asOf: new Date().toISOString(),
    };
    return {
      country: result.country,
      from: result.from,
      to: result.to,
      workdays: result.workdays,
      totalDays: result.totalDays,
      meta,
    };
  }
}
