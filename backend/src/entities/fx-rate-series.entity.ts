import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { DataSourceRef } from "./data-source.entity";

@Entity("fx_rate_series")
@Index(["base", "quote", "date"], { unique: true })
export class FxRateSeries {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "char", length: 3 })
  base: string;

  @Column({ type: "char", length: 3 })
  quote: string;

  @Column({ type: "date" })
  date: string;

  @Column({ type: "decimal", precision: 18, scale: 8 })
  value: number;

  @Column({ type: "varchar", length: 64 })
  sourceId: string;

  @ManyToOne(() => DataSourceRef, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "sourceId", referencedColumnName: "id" })
  source: DataSourceRef;

  @Column({ type: "varchar", length: 64 })
  timezone: string;

  @Column({ type: "varchar", length: 64, nullable: true })
  revision: string | null;

  @Column({ type: "timestamptz" })
  ingestedAt: Date;

  @Column({ type: "varchar", length: 64, nullable: true })
  rawPayloadHash: string | null;
}
