export interface ApiMeta {
    source: string;
    timezone: string;
    revision?: string;
    asOf: string;
    stale?: boolean;
}
export interface PolicyRatePoint {
    date: string;
    value: number;
}
export interface PolicyRateResponse {
    country: string;
    rates: PolicyRatePoint[];
    meta: ApiMeta;
}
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
export interface InflationResponse {
    country: string;
    data: Record<string, number>;
    meta: ApiMeta;
}
export interface CalendarDayResponse {
    country: string;
    date: string;
    isWorkday: boolean;
    isHoliday: boolean;
    holidayName?: string;
    meta: ApiMeta;
}
export interface BusinessDaysResponse {
    country: string;
    from: string;
    to: string;
    workdays: string[];
    totalDays: number;
    meta: ApiMeta;
}
export type DayCountConvention = "ACT/365F" | "ACT/360" | "30E/360" | "business-days";
export interface DayCountComputeRequest {
    from: string;
    to: string;
    convention: DayCountConvention;
    country?: string;
    ruleVersion?: string;
}
export interface DayCountComputeResponse {
    from: string;
    to: string;
    convention: DayCountConvention;
    days: number;
    denominator?: number;
    meta: ApiMeta;
}
export interface DataSourceMeta {
    id: string;
    name: string;
    url?: string;
    updatePolicy: string;
}
export interface CountryMeta {
    code: string;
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
