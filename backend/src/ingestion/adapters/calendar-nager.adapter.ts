import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { HolidayCalendarDay } from "../../entities/holiday-calendar-day.entity";
import { BusinessCalendarRule } from "../../entities/business-calendar-rule.entity";
import { DataSourceRef } from "../../entities/data-source.entity";
import { COUNTRY_SEED } from "../../seed/countries.seed";

const NAGER_SOURCE_ID = "nager-at";

/** App country code -> ISO2 for Nager API */
const APP_TO_ISO2: Record<string, string> = {
  ru: "RU",
  us: "US",
  uk: "GB",
  de: "DE",
  fr: "FR",
  pl: "PL",
  ua: "UA",
  es: "ES",
  nl: "NL",
  se: "SE",
  kz: "KZ",
  br: "BR",
  in: "IN",
  by: "BY",
  uz: "UZ",
  eg: "EG",
  ae: "AE",
  sa: "SA",
  qa: "QA",
  iran: "IR",
};

interface NagerHoliday {
  date: string;
  name: string;
  countryCode: string;
}

@Injectable()
export class CalendarNagerAdapter {
  constructor(
    @InjectRepository(HolidayCalendarDay)
    private readonly holidayRepo: Repository<HolidayCalendarDay>,
    @InjectRepository(BusinessCalendarRule)
    private readonly ruleRepo: Repository<BusinessCalendarRule>,
    @InjectRepository(DataSourceRef)
    private readonly sourceRepo: Repository<DataSourceRef>,
  ) {}

  async ingest(country: string): Promise<{ ingested: number }> {
    const iso2 = APP_TO_ISO2[country];
    if (!iso2) return { ingested: 0 };
    await this.ensureSourceExists();
    const seedRow = COUNTRY_SEED.find((c) => c.code === country);
    const timezone = seedRow?.timezone ?? "UTC";
    const years = [2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030];
    let total = 0;
    for (const year of years) {
      const list = await this.fetchYear(iso2, year);
      for (const h of list) {
        await this.holidayRepo.upsert(
          {
            country,
            date: h.date,
            isHoliday: true,
            isWorkdayOverride: false,
            holidayName: h.name,
            sourceId: NAGER_SOURCE_ID,
          },
          { conflictPaths: ["country", "date"] },
        );
        total++;
      }
    }
    await this.ensureBusinessRule(country, timezone);
    return { ingested: total };
  }

  private async ensureSourceExists(): Promise<void> {
    const existing = await this.sourceRepo.findOne({
      where: { id: NAGER_SOURCE_ID },
    });
    if (!existing) {
      await this.sourceRepo.save({
        id: NAGER_SOURCE_ID,
        name: "Nager.Date Public Holidays",
        url: "https://date.nager.at/api/v3/PublicHolidays",
        updatePolicy: "yearly",
      });
    }
  }

  private async ensureBusinessRule(country: string, timezone: string): Promise<void> {
    const existing = await this.ruleRepo.findOne({ where: { country } });
    if (!existing) {
      await this.ruleRepo.save(
        this.ruleRepo.create({
          country,
          version: "default",
          weekendPattern: "Sat,Sun",
          timezone,
        }),
      );
    }
  }

  private async fetchYear(iso2: string, year: number): Promise<NagerHoliday[]> {
    const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/${iso2}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return [];
    const arr = (await res.json()) as Array<{ date: string; name: string; countryCode: string }>;
    return arr.map(({ date, name, countryCode }) => ({ date, name, countryCode }));
  }
}
