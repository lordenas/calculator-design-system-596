import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { DataSourceRef } from "./data-source.entity";

@Entity("policy_rate_series")
@Index(["country", "date"], { unique: true })
export class PolicyRateSeries {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 8, nullable: true })
  country: string | null;

  @Column({ type: "date" })
  date: string;

  @Column({ type: "decimal", precision: 10, scale: 4 })
  rate: number;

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
