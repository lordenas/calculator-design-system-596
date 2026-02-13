import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { DataSourceRef } from "./data-source.entity";

@Entity("inflation_series")
@Index(["country", "periodMonth"], { unique: true })
export class InflationSeries {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "char", length: 2 })
  country: string;

  @Column({ type: "varchar", length: 7 })
  periodMonth: string; // YYYY-MM or YYYY

  @Column({ type: "decimal", precision: 10, scale: 4 })
  value: number;

  @Column({ type: "varchar", length: 16, default: "percent" })
  unit: string;

  @Column({ type: "varchar", length: 64 })
  sourceId: string;

  @ManyToOne(() => DataSourceRef, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "sourceId", referencedColumnName: "id" })
  source: DataSourceRef;

  @Column({ type: "varchar", length: 64, nullable: true })
  revision: string | null;

  @Column({ type: "timestamptz" })
  ingestedAt: Date;

  @Column({ type: "varchar", length: 64, nullable: true })
  rawPayloadHash: string | null;
}
