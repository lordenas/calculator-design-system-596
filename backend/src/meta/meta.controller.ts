import { Controller, Get } from "@nestjs/common";
import { MetaService } from "./meta.service";
import type {
  MetaSourcesResponse,
  MetaCountriesResponse,
} from "@shared/backend-api-v1";

@Controller("meta")
export class MetaController {
  constructor(private readonly metaService: MetaService) {}

  @Get("sources")
  async getSources(): Promise<MetaSourcesResponse> {
    const sources = await this.metaService.getSources();
    return { sources };
  }

  @Get("countries")
  async getCountries(): Promise<MetaCountriesResponse> {
    const countries = await this.metaService.getCountries();
    return { countries };
  }
}
