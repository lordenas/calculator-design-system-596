import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from "typeorm";

@Entity("business_calendar_rule")
@Index(["country", "version"])
export class BusinessCalendarRule {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 8 })
  country: string;

  @Column({ type: "varchar", length: 32 })
  version: string;

  @Column({ type: "varchar", length: 32, default: "Sat,Sun" })
  weekendPattern: string;

  @Column({ type: "jsonb", nullable: true })
  shiftRulesJson: Record<string, unknown> | null;

  @Column({ type: "varchar", length: 64 })
  timezone: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
