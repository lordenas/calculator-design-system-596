import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from "typeorm";

@Entity("ingestion_error")
@Index(["jobName", "createdAt"])
export class IngestionError {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 64 })
  jobName: string;

  @Column({ type: "varchar", length: 64, nullable: true })
  sourceId: string | null;

  @Column({ type: "text" })
  message: string;

  @Column({ type: "text", nullable: true })
  payload: string | null;

  @Column({ type: "int", default: 0 })
  retryCount: number;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
