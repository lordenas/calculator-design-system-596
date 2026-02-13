import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PolicyRateController } from "./policy-rate.controller";
import { PolicyRateService } from "./policy-rate.service";
import { PolicyRateSeries } from "../entities/policy-rate-series.entity";

@Module({
  imports: [TypeOrmModule.forFeature([PolicyRateSeries])],
  controllers: [PolicyRateController],
  providers: [PolicyRateService],
  exports: [PolicyRateService],
})
export class PolicyRateModule {}
