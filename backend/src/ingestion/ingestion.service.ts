import { Injectable, Inject } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import type { Cache } from "cache-manager";
import { IngestionError } from "../entities/ingestion-error.entity";
import { PolicyRateCbrAdapter } from "./adapters/policy-rate-cbr.adapter";
import { PolicyRateEcbAdapter } from "./adapters/policy-rate-ecb.adapter";
import { PolicyRateFredAdapter } from "./adapters/policy-rate-fred.adapter";
import { PolicyRateWorldBankAdapter } from "./adapters/policy-rate-worldbank.adapter";
import { CalendarNagerAdapter } from "./adapters/calendar-nager.adapter";
import { ALL_JOBS, isCalendarJob } from "./ingestion.jobs";

const INGESTION_RETRY_ATTEMPTS = 3;
const INGESTION_RETRY_DELAY_MS = 2000;

export interface JobResult {
  job: string;
  ok: boolean;
  message?: string;
  ingested?: number;
}

@Injectable()
export class IngestionService {
  constructor(
    @InjectRepository(IngestionError)
    private readonly errorRepo: Repository<IngestionError>,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    private readonly policyRateCbr: PolicyRateCbrAdapter,
    private readonly policyRateEcb: PolicyRateEcbAdapter,
    private readonly policyRateFred: PolicyRateFredAdapter,
    private readonly policyRateWorldBank: PolicyRateWorldBankAdapter,
    private readonly calendarNager: CalendarNagerAdapter,
  ) {}

  /** Daily 06:00 UTC: policy rates, FX */
  @Cron("0 6 * * *", { timeZone: "UTC" })
  async runDailyIngestion() {
    await this.runJobWithRetry("policy-rate-ru", () =>
      this.policyRateCbr.ingest("ru"),
    );
  }

  /** Monthly 07:00 UTC (1st): inflation */
  @Cron("0 7 1 * *", { timeZone: "UTC" })
  async runMonthlyInflation() {
    // Placeholder: inflation ingestion jobs
  }

  /** Yearly Q4 / pre-year: calendars */
  @Cron("0 8 1 10 *", { timeZone: "UTC" })
  async runYearlyCalendars() {
    // Placeholder: calendar ingestion jobs
  }

  getAllJobNames(): string[] {
    return [...ALL_JOBS];
  }

  async runJob(
    jobName: string,
  ): Promise<{ ok: boolean; message?: string; ingested?: number }> {
    try {
      if (jobName === "policy-rate-ru") {
        const { ingested } = await this.policyRateCbr.ingest("ru");
        await this.invalidateCacheForJob(jobName);
        return { ok: true, ingested };
      }
      if (jobName === "policy-rate-eu") {
        const { ingested } = await this.policyRateEcb.ingest("eu");
        await this.invalidateCacheForJob(jobName);
        return { ok: true, ingested };
      }
      if (jobName === "policy-rate-us") {
        const { ingested } = await this.policyRateFred.ingest("us");
        await this.invalidateCacheForJob(jobName);
        return { ok: true, ingested };
      }
      if (jobName === "policy-rate-worldbank") {
        const { WORLD_BANK_POLICY_COUNTRIES } = await import(
          "./ingestion.jobs"
        );
        let total = 0;
        for (const country of WORLD_BANK_POLICY_COUNTRIES) {
          const { ingested } = await this.policyRateWorldBank.ingest(country);
          total += ingested;
          if (country) await this.cache.del(`policy-rate:${country}`);
        }
        return { ok: true, ingested: total };
      }
      const calendar = isCalendarJob(jobName);
      if (calendar) {
        const { ingested } = await this.calendarNager.ingest(calendar.country);
        return { ok: true, ingested };
      }
      return { ok: false, message: `Unknown job: ${jobName}` };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await this.recordError(jobName, null, message, null);
      return { ok: false, message };
    }
  }

  /** Run all known jobs sequentially; returns one result per job. */
  async runAll(): Promise<JobResult[]> {
    const results: JobResult[] = [];
    for (const job of ALL_JOBS) {
      const r = await this.runJob(job);
      results.push({
        job,
        ok: r.ok,
        message: r.message,
        ingested: r.ingested,
      });
    }
    return results;
  }

  private async invalidateCacheForJob(jobName: string): Promise<void> {
    if (jobName === "policy-rate-ru") await this.cache.del("policy-rate:ru");
    if (jobName === "policy-rate-eu") await this.cache.del("policy-rate:eu");
    if (jobName === "policy-rate-us") await this.cache.del("policy-rate:us");
    // policy-rate-worldbank invalidates per country in runJob
  }

  private async runJobWithRetry(
    jobName: string,
    fn: () => Promise<unknown>,
  ): Promise<void> {
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= INGESTION_RETRY_ATTEMPTS; attempt++) {
      try {
        await fn();
        return;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (attempt < INGESTION_RETRY_ATTEMPTS) {
          await this.delay(INGESTION_RETRY_DELAY_MS * attempt);
        }
      }
    }
    await this.recordError(
      jobName,
      null,
      lastError?.message ?? "Unknown error",
      null,
    );
    throw lastError;
  }

  private async recordError(
    jobName: string,
    sourceId: string | null,
    message: string,
    payload: string | null,
  ): Promise<void> {
    const row = this.errorRepo.create({
      jobName,
      sourceId,
      message,
      payload,
      retryCount: INGESTION_RETRY_ATTEMPTS,
    });
    await this.errorRepo.save(row);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
