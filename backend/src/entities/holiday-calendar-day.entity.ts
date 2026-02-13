import {
  Entity,
  PrimaryColumn,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { DataSourceRef } from "./data-source.entity";

@Entity("holiday_calendar_day")
@Index(["country", "date"])
export class HolidayCalendarDay {
  @PrimaryColumn({ type: "varchar", length: 8 })
  country: string;

  @PrimaryColumn({ type: "date" })
  date: string;

  @Column({ type: "boolean", default: false })
  isHoliday: boolean;

  @Column({ type: "boolean", default: false })
  isWorkdayOverride: boolean;

  @Column({ type: "varchar", length: 255, nullable: true })
  holidayName: string | null;

  @Column({ type: "varchar", length: 64 })
  sourceId: string;

  @ManyToOne(() => DataSourceRef, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "sourceId", referencedColumnName: "id" })
  source: DataSourceRef;
}
