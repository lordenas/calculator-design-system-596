import { COUNTRY_SEED } from "../seed/countries.seed";

/** Countries filled via World Bank (FR.INR.RINR); ru/us/eu use CBR/FRED/ECB. */
export const WORLD_BANK_POLICY_COUNTRIES = COUNTRY_SEED.filter(
  (c) => c.code !== "ru" && c.code !== "us" && c.code !== "eu"
).map((c) => c.code);

/** Policy rate jobs: one per source/country */
export const POLICY_RATE_JOBS = [
  { job: "policy-rate-ru", country: "ru" },
  { job: "policy-rate-eu", country: "eu" },
  { job: "policy-rate-us", country: "us" },
  { job: "policy-rate-worldbank", country: "" },
] as const;

/** Calendar jobs: one per country (Nager) */
export const CALENDAR_JOBS = COUNTRY_SEED.map((c) => ({
  job: `calendar-${c.code}` as const,
  country: c.code,
}));

export const ALL_JOBS: ReadonlyArray<string> = [
  ...POLICY_RATE_JOBS.map((j) => j.job),
  ...CALENDAR_JOBS.map((j) => j.job),
];

export function isPolicyRateJob(job: string): boolean {
  return (
    job === "policy-rate-ru" ||
    job === "policy-rate-eu" ||
    job === "policy-rate-us" ||
    job === "policy-rate-worldbank"
  );
}

export function isCalendarJob(job: string): { country: string } | null {
  const m = /^calendar-(.+)$/.exec(job);
  if (!m) return null;
  return { country: m[1] };
}
