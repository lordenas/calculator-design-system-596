import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Country } from "../entities/country.entity";
import { COUNTRY_SEED } from "./countries.seed";

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    @InjectRepository(Country)
    private readonly countryRepo: Repository<Country>,
  ) {}

  async onModuleInit() {
    await this.seedCountries();
  }

  private async seedCountries(): Promise<void> {
    const count = await this.countryRepo.count();
    if (count > 0) return;
    for (const row of COUNTRY_SEED) {
      await this.countryRepo.save(
        this.countryRepo.create({
          code: row.code,
          iso3: row.iso3,
          timezone: row.timezone,
          currency: row.currency,
          active: row.active,
        }),
      );
    }
    console.log(`[Seed] Inserted ${COUNTRY_SEED.length} countries.`);
  }
}
