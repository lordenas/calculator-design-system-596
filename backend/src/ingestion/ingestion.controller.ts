import { Controller, Get, Post, Query, Headers, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { IngestionService, type JobResult } from "./ingestion.service";

@Controller("admin/ingestion")
export class IngestionController {
  constructor(
    private readonly ingestionService: IngestionService,
    private readonly config: ConfigService,
  ) {}

  private checkApiKey(apiKey?: string): void {
    const expectedKey = this.config.get("ADMIN_API_KEY");
    if (expectedKey && apiKey !== expectedKey) {
      throw new UnauthorizedException("Invalid or missing x-api-key");
    }
  }

  @Get("jobs")
  listJobs(
    @Headers("x-api-key") apiKey?: string,
  ): { jobs: string[] } {
    this.checkApiKey(apiKey);
    return { jobs: this.ingestionService.getAllJobNames() };
  }

  @Post("run")
  async run(
    @Query("job") job: string,
    @Headers("x-api-key") apiKey?: string,
  ): Promise<{ ok: boolean; message?: string; ingested?: number }> {
    this.checkApiKey(apiKey);
    return this.ingestionService.runJob(job);
  }

  @Post("run-all")
  async runAll(
    @Headers("x-api-key") apiKey?: string,
  ): Promise<{ results: JobResult[] }> {
    this.checkApiKey(apiKey);
    const results = await this.ingestionService.runAll();
    return { results };
  }
}
