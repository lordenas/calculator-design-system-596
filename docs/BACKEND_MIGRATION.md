# Миграция калькуляторов на Backend API

## Обзор

Отдельный Nest.js backend (`backend/`) отдаёт стабильные данные (ключевая ставка, инфляция, календарь, FX, day count). Фронт может использовать либо backend по `NEXT_PUBLIC_BACKEND_URL`, либо текущие Next.js API routes (`/api/*`) как fallback.

## Настройка

1. **Без backend** (по умолчанию): не задавайте `NEXT_PUBLIC_BACKEND_URL`. Калькуляторы продолжают ходить в `/api/key-rate`, `/api/inflation` и т.д.

2. **С backend**: в `.env.local` задайте:
   ```bash
   NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
   ```
   Запустите backend: `cd backend && pnpm install && pnpm start:dev`. Поднимите PostgreSQL и при необходимости выполните первичный ingestion (например, `POST /v1/admin/ingestion/run?job=policy-rate-ru`).

## Централизованный клиент

Все запросы к данным backend/API идут через [client/lib/backend-api.ts](client/lib/backend-api.ts):

- `fetchKeyRate()` — ключевая ставка ЦБ (для пеней, ГК 395, штраф ДДУ). Возвращает `{ rates, updatedAt }`.
- `fetchInflation(country)` — инфляция по стране. Возвращает `InflationApiResponse`.

При наличии `NEXT_PUBLIC_BACKEND_URL` клиент обращается к `/v1/rates/policy` и `/v1/inflation`; иначе — к `/api/key-rate` и `/api/inflation`.

## Уже переведённые калькуляторы

| Калькулятор | Данные | Статус |
|-------------|--------|--------|
| PeniCalculator | key-rate | использует `fetchKeyRate()` |
| Gk395Calculator | key-rate | использует `fetchKeyRate()` |
| PenaltyDduCalculator | key-rate | использует `fetchKeyRate()` |
| InflationCalculator | inflation | использует `fetchInflation(country)` |

## Дальнейшие шаги

1. **Календарь / производственный календарь**: при появлении использования календаря на фронте добавить в `backend-api.ts` функции `fetchCalendarDay(country, date)` и `fetchBusinessDays(country, from, to)`, вызывающие `/v1/calendar/day` и `/v1/calendar/business-days`.
2. **Day count**: при необходимости расчёта дней по конвенции — добавить `fetchDayCount(body)` к `POST /v1/day-count/compute`.
3. **FX**: при появлении калькуляторов с валютой — добавить `fetchFxRates(base, quote, from, to)`.
4. После полного перевода на backend можно удалить Next.js API routes `app/api/key-rate` и `app/api/inflation` (или оставить как резерв).
