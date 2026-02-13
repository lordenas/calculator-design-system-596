import { IsString, IsOptional, IsIn } from "class-validator";
import type { DayCountConvention } from "@shared/backend-api-v1";

const CONVENTIONS: DayCountConvention[] = [
  "ACT/365F",
  "ACT/360",
  "30E/360",
  "business-days",
];

export class DayCountComputeDto {
  @IsString()
  from: string;

  @IsString()
  to: string;

  @IsIn(CONVENTIONS)
  convention: DayCountConvention;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  ruleVersion?: string;
}
