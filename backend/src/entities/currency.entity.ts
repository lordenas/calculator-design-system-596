import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("currency")
export class Currency {
  @PrimaryColumn({ type: "char", length: 3 })
  code: string; // ISO 4217

  @Column({ type: "varchar", length: 64, nullable: true })
  name: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
