/**
 * Backend API v1 response contracts.
 * Used by Nest backend and frontend API client for type-safe requests/responses.
 */

/** Metadata present on all v1 data responses */
export interface ApiMeta {
  source: string;
  timezone: string;
  revision?: string;
  asOf: string; // ISO datetime
  stale?: boolean;
}

/** Single policy rate point */
export interface PolicyRatePoint {
  date: string; // YYYY-MM-DD
  value: number;
}

export interface PolicyRateResponse {
  country: string;
  rates: PolicyRatePoint[];
  meta: ApiMeta;
}

/** Single FX rate point */
export interface FxRatePoint {
  date: string;
  value: number;
}

export interface FxRatesResponse {
  base: string;
  quote: string;
  rates: FxRatePoint[];
  meta: ApiMeta;
}

/** Inflation: year or year-month to value (%) */
export interface InflationResponse {
  country: string;
  data: Record<string, number>; // e.g. "2020" or "2020-01" -> rate
  meta: ApiMeta;
}

/** Single day info */
export interface CalendarDayResponse {
  country: string;
  date: string;
  isWorkday: boolean;
  isHoliday: boolean;
  holidayName?: string;
  meta: ApiMeta;
}

/** Business days in range */
export interface BusinessDaysResponse {
  country: string;
  from: string;
  to: string;
  workdays: string[]; // YYYY-MM-DD list
  totalDays: number;
  meta: ApiMeta;
}

/** Day count result */
export type DayCountConvention = "ACT/365F" | "ACT/360" | "30E/360" | "business-days";

export interface DayCountComputeRequest {
  from: string; // YYYY-MM-DD
  to: string;
  convention: DayCountConvention;
  country?: string; // required for business-days
  ruleVersion?: string;
}

export interface DayCountComputeResponse {
  from: string;
  to: string;
  convention: DayCountConvention;
  days: number;
  denominator?: number; // for fraction: days/denominator
  meta: ApiMeta;
}

/** Meta: data source entry */
export interface DataSourceMeta {
  id: string;
  name: string;
  url?: string;
  updatePolicy: string;
}

/** Meta: country entry */
export interface CountryMeta {
  code: string; // iso2
  iso3?: string;
  timezone: string;
  currency: string;
  active: boolean;
}

export interface MetaSourcesResponse {
  sources: DataSourceMeta[];
}

export interface MetaCountriesResponse {
  countries: CountryMeta[];
}
