import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Country } from "../entities/country.entity";
import { DataSourceRef } from "../entities/data-source.entity";
import type { CountryMeta, DataSourceMeta } from "@shared/backend-api-v1";

@Injectable()
export class MetaService {
  constructor(
    @InjectRepository(Country)
    private readonly countryRepo: Repository<Country>,
    @InjectRepository(DataSourceRef)
    private readonly sourceRepo: Repository<DataSourceRef>,
  ) {}

  async getSources(): Promise<DataSourceMeta[]> {
    const rows = await this.sourceRepo.find({ order: { id: "ASC" } });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      url: r.url ?? undefined,
      updatePolicy: r.updatePolicy,
    }));
  }

  async getCountries(): Promise<CountryMeta[]> {
    const rows = await this.countryRepo.find({
      where: { active: true },
      order: { code: "ASC" },
    });
    return rows.map((r) => ({
      code: r.code,
      iso3: r.iso3 ?? undefined,
      timezone: r.timezone,
      currency: r.currency,
      active: r.active,
    }));
  }
}
