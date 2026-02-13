import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, Between } from "typeorm";
import { HolidayCalendarDay } from "../entities/holiday-calendar-day.entity";
import { BusinessCalendarRule } from "../entities/business-calendar-rule.entity";
import { addDays, parseISO, format, isBefore } from "date-fns";

const WEEKEND_SAT_SUN = [0, 6]; // Sunday=0, Saturday=6

@Injectable()
export class CalendarService {
  constructor(
    @InjectRepository(HolidayCalendarDay)
    private readonly holidayRepo: Repository<HolidayCalendarDay>,
    @InjectRepository(BusinessCalendarRule)
    private readonly ruleRepo: Repository<BusinessCalendarRule>,
  ) {}

  async getDay(
    country: string,
    date: string,
  ): Promise<{
    country: string;
    date: string;
    isWorkday: boolean;
    isHoliday: boolean;
    holidayName?: string;
    timezone: string;
    sourceName?: string;
  }> {
    const holiday = await this.holidayRepo.findOne({
      where: { country, date },
      relations: ["source"],
    });
    const rule = await this.ruleRepo.findOne({
      where: { country },
      order: { createdAt: "DESC" },
    });
    const timezone = rule?.timezone ?? "Europe/Moscow";
    const d = parseISO(date);
    const dayOfWeek = d.getDay();
    const isWeekend = WEEKEND_SAT_SUN.includes(dayOfWeek);
    const isHoliday = holiday?.isHoliday ?? false;
    const isWorkdayOverride = holiday?.isWorkdayOverride ?? false;
    const isWorkday = isWorkdayOverride
      ? true
      : isHoliday
        ? false
        : !isWeekend;
    return {
      country,
      date,
      isWorkday,
      isHoliday,
      holidayName: holiday?.holidayName ?? undefined,
      timezone,
      sourceName: holiday?.source?.name,
    };
  }

  async getBusinessDays(
    country: string,
    from: string,
    to: string,
  ): Promise<{
    country: string;
    from: string;
    to: string;
    workdays: string[];
    totalDays: number;
    timezone: string;
    sourceName?: string;
  }> {
    const rule = await this.ruleRepo.findOne({
      where: { country },
      order: { createdAt: "DESC" },
    });
    const timezone = rule?.timezone ?? "Europe/Moscow";
    const holidays = await this.holidayRepo.find({
      where: { country, date: Between(from, to) },
      relations: ["source"],
    });
    const holidaySet = new Set(holidays.map((h) => h.date));
    const overrideSet = new Set(
      holidays.filter((h) => h.isWorkdayOverride).map((h) => h.date),
    );
    const sourceName = holidays[0]?.source?.name;
    const workdays: string[] = [];
    let current = parseISO(from);
    const end = parseISO(to);
    while (!isBefore(end, current)) {
      const dateStr = format(current, "yyyy-MM-dd");
      const dayOfWeek = current.getDay();
      const isWeekend = WEEKEND_SAT_SUN.includes(dayOfWeek);
      const isHoliday = holidaySet.has(dateStr);
      const isOverride = overrideSet.has(dateStr);
      const workday = isOverride
        ? true
        : isHoliday
          ? false
          : !isWeekend;
      if (workday) workdays.push(dateStr);
      current = addDays(current, 1);
    }
    return {
      country,
      from,
      to,
      workdays,
      totalDays: workdays.length,
      timezone,
      sourceName,
    };
  }
}
