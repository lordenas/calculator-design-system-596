import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InflationController } from "./inflation.controller";
import { InflationService } from "./inflation.service";
import { InflationSeries } from "../entities/inflation-series.entity";

@Module({
  imports: [TypeOrmModule.forFeature([InflationSeries])],
  controllers: [InflationController],
  providers: [InflationService],
  exports: [InflationService],
})
export class InflationModule {}
