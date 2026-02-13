import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MetaController } from "./meta.controller";
import { MetaService } from "./meta.service";
import { Country } from "../entities/country.entity";
import { DataSourceRef } from "../entities/data-source.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Country, DataSourceRef])],
  controllers: [MetaController],
  providers: [MetaService],
  exports: [MetaService],
})
export class MetaModule {}
