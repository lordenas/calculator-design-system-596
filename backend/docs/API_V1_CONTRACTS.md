# Backend API v1 Contracts

Base URL: `/v1` (or `http://localhost:3001/v1` when running backend standalone).

All data responses include a `meta` object: `source`, `timezone`, `revision` (optional), `asOf` (ISO datetime), `stale` (optional).

## Endpoints

### Health (no prefix)
- `GET /health/live` — liveness
- `GET /health/ready` — readiness

### Calendar
- `GET /v1/calendar/day?country=ru&date=2026-01-09` — single day (isWorkday, isHoliday, holidayName)
- `GET /v1/calendar/business-days?country=ru&from=2026-01-01&to=2026-12-31` — list of workdays in range

### Policy rates
- `GET /v1/rates/policy?country=ru&from=2020-01-01&to=2026-12-31` — key rate history (date, value)

### FX
- `GET /v1/fx/rates?base=EUR&quote=USD&from=...&to=...` — FX rate series

### Inflation
- `GET /v1/inflation?country=ru&from=2018-01&to=2026-01` — inflation data (period -> value %)

### Day count
- `POST /v1/day-count/compute` — body: `{ from, to, convention, country?, ruleVersion? }`  
  Conventions: `ACT/365F`, `ACT/360`, `30E/360`, `business-days` (country required for business-days).  
  Response: `{ from, to, convention, days, denominator?, meta }`

### Meta
- `GET /v1/meta/sources` — list of data sources
- `GET /v1/meta/countries` — list of supported countries (code, iso3, timezone, currency, active)

### Admin (optional API key)
- `POST /v1/admin/ingestion/run?job=policy-rate-ru` — trigger ingestion job. Header `x-api-key` if `ADMIN_API_KEY` is set.
