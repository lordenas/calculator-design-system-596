import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from "typeorm";

@Entity("financial_rule_set")
@Index(["country", "effectiveFrom", "effectiveTo"])
export class FinancialRuleSet {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "char", length: 2 })
  country: string;

  @Column({ type: "varchar", length: 32 })
  version: string;

  @Column({ type: "date" })
  effectiveFrom: string;

  @Column({ type: "date" })
  effectiveTo: string;

  @Column({ type: "jsonb", nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
