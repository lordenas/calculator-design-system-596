import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("country")
export class Country {
  @PrimaryColumn({ type: "varchar", length: 8 })
  code: string; // app country code (ru, us, uk, iran, …)

  @Column({ type: "char", length: 3, nullable: true })
  iso3: string | null;

  @Column({ type: "varchar", length: 64 })
  timezone: string;

  @Column({ type: "char", length: 3 })
  currency: string;

  @Column({ type: "boolean", default: true })
  active: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
