import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CalendarController } from "./calendar.controller";
import { CalendarService } from "./calendar.service";
import { HolidayCalendarDay } from "../entities/holiday-calendar-day.entity";
import { BusinessCalendarRule } from "../entities/business-calendar-rule.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([HolidayCalendarDay, BusinessCalendarRule]),
  ],
  controllers: [CalendarController],
  providers: [CalendarService],
  exports: [CalendarService],
})
export class CalendarModule {}
