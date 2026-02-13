import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("data_source")
export class DataSourceRef {
  @PrimaryColumn({ type: "varchar", length: 64 })
  id: string;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "varchar", length: 512, nullable: true })
  url: string | null;

  @Column({ type: "varchar", length: 128, nullable: true })
  license: string | null;

  @Column({ type: "varchar", length: 64, nullable: true })
  reliability: string | null;

  @Column({ type: "varchar", length: 64 })
  updatePolicy: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
