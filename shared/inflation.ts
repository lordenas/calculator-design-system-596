/** Map of year (string) to annual inflation rate (%). */
export type InflationData = Record<string, number>;

export interface InflationApiResponse {
  data: InflationData;
  error?: string;
}
