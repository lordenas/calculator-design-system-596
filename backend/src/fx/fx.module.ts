import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FxController } from "./fx.controller";
import { FxService } from "./fx.service";
import { FxRateSeries } from "../entities/fx-rate-series.entity";

@Module({
  imports: [TypeOrmModule.forFeature([FxRateSeries])],
  controllers: [FxController],
  providers: [FxService],
  exports: [FxService],
})
export class FxModule {}
