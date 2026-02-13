import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CacheModule } from "@nestjs/cache-manager";
import { ScheduleModule } from "@nestjs/schedule";
import { CalendarModule } from "./calendar/calendar.module";
import { PolicyRateModule } from "./policy-rate/policy-rate.module";
import { FxModule } from "./fx/fx.module";
import { InflationModule } from "./inflation/inflation.module";
import { DayCountModule } from "./day-count/day-count.module";
import { MetaModule } from "./meta/meta.module";
import { HealthModule } from "./health/health.module";
import { IngestionModule } from "./ingestion/ingestion.module";
import { SeedModule } from "./seed/seed.module";
import * as entities from "./entities";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: "postgres",
        url: config.get("DATABASE_URL", "postgresql://localhost:5432/calcify"),
        entities: Object.values(entities),
        autoLoadEntities: false,
        synchronize: config.get("NODE_ENV") !== "production",
        logging: config.get("NODE_ENV") === "development",
      }),
      inject: [ConfigService],
    }),
    CacheModule.register({
      isGlobal: true,
      ttl: 24 * 60 * 60 * 1000, // 24h in ms
      max: 1000,
    }),
    ScheduleModule.forRoot(),
    HealthModule,
    CalendarModule,
    PolicyRateModule,
    FxModule,
    InflationModule,
    DayCountModule,
    MetaModule,
    IngestionModule,
    SeedModule,
  ],
})
export class AppModule {}
