import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { IngestionService } from "./ingestion.service";
import { IngestionController } from "./ingestion.controller";
import { PolicyRateCbrAdapter } from "./adapters/policy-rate-cbr.adapter";
import { PolicyRateEcbAdapter } from "./adapters/policy-rate-ecb.adapter";
import { PolicyRateFredAdapter } from "./adapters/policy-rate-fred.adapter";
import { PolicyRateWorldBankAdapter } from "./adapters/policy-rate-worldbank.adapter";
import { CalendarNagerAdapter } from "./adapters/calendar-nager.adapter";
import { PolicyRateSeries } from "../entities/policy-rate-series.entity";
import { FxRateSeries } from "../entities/fx-rate-series.entity";
import { InflationSeries } from "../entities/inflation-series.entity";
import { HolidayCalendarDay } from "../entities/holiday-calendar-day.entity";
import { BusinessCalendarRule } from "../entities/business-calendar-rule.entity";
import { IngestionError } from "../entities/ingestion-error.entity";
import { DataSourceRef } from "../entities/data-source.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PolicyRateSeries,
      FxRateSeries,
      InflationSeries,
      HolidayCalendarDay,
      BusinessCalendarRule,
      IngestionError,
      DataSourceRef,
    ]),
  ],
  controllers: [IngestionController],
  providers: [
    IngestionService,
    PolicyRateCbrAdapter,
    PolicyRateEcbAdapter,
    PolicyRateFredAdapter,
    PolicyRateWorldBankAdapter,
    CalendarNagerAdapter,
  ],
  exports: [IngestionService],
})
export class IngestionModule {}
