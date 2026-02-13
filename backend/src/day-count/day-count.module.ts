import { Module } from "@nestjs/common";
import { DayCountController } from "./day-count.controller";
import { DayCountService } from "./day-count.service";
import { CalendarModule } from "../calendar/calendar.module";

@Module({
  imports: [CalendarModule],
  controllers: [DayCountController],
  providers: [DayCountService],
  exports: [DayCountService],
})
export class DayCountModule {}
