# Заполнение данных по другим странам

## Что уже есть

1. **Справочник стран**  
   При первом запуске бэкенда в таблицу `country` автоматически заполняются страны из [backend/src/seed/countries.seed.ts](../src/seed/countries.seed.ts). Список совпадает с `supportedCountries` на фронте. Проверка: `GET /v1/meta/countries`.

2. **Ключевая ставка — только РФ**  
   Реализован один джоб:
   ```bash
   curl -X POST "http://localhost:3001/v1/admin/ingestion/run?job=policy-rate-ru"
   ```
   Данные берутся с CBR XML и пишутся в `policy_rate_series` (country = `ru`).

## Как добавить данные по другим странам

### Ключевые ставки (policy rates)

Нужны отдельные адаптеры и джобы по источникам:

| Страна/регион | Источник | API/формат                                             | Что сделать                                                                       |
| ------------- | -------- | ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| EU (ЕЦБ)      | ECB SDW  | [SDW API](https://sdw.ecb.europa.eu/)                  | Новый адаптер `PolicyRateEcbAdapter`, джоб `policy-rate-eu` (или по коду страны). |
| США           | FRED     | [FRED API](https://fred.stlouisfed.org/docs/api/fred/) | Адаптер `PolicyRateFredAdapter`, джоб `policy-rate-us`.                           |
| UK            | BoE      | Bank of England API                                    | Адаптер + джоб `policy-rate-uk`.                                                  |
| Польша        | NBP      | NBP API                                                | Адаптер + джоб `policy-rate-pl`.                                                  |

Шаги:

1. Создать файл в `backend/src/ingestion/adapters/`, например `policy-rate-ecb.adapter.ts`.
2. Реализовать метод `ingest(country: string)`: запрос к API, нормализация в формат `{ date, value }[]`, запись в `policy_rate_series` (и при необходимости создание записи в `data_source`).
3. В `IngestionService.runJob()` добавить ветку для нового джоба (например `policy-rate-eu`) и вызывать новый адаптер.
4. При необходимости завести cron в `IngestionService` или вызывать джоб вручную:
   ```bash
   curl -X POST "http://localhost:3001/v1/admin/ingestion/run?job=policy-rate-eu"
   ```

### Производственный календарь / праздники

| Источник                                                 | Назначение  | Что сделать                                                                                           |
| -------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| [calendar.kuzyak.in](https://calendar.kuzyak.in/swagger) | РФ          | Адаптер календаря RU, заполнение `holiday_calendar_day` и при необходимости `business_calendar_rule`. |
| [date.nager.at](https://date.nager.at)                   | Много стран | Адаптер по country code, заполнение `holiday_calendar_day` для выбранных стран.                       |

После реализации адаптеров — добавить джоб(ы) (например `calendar-ru`, `calendar-all`) и вызывать их по крону или вручную так же через `POST /v1/admin/ingestion/run?job=...`.

### Инфляция

Сейчас инфляция на фронте грузится с World Bank / IMF. Чтобы хранить её в БД по странам:

- Адаптер, который дергает World Bank (и при необходимости IMF), нормализует в год/месяц и пишет в `inflation_series` с привязкой к `country`.
- Джоб вида `inflation-all` или `inflation-{country}` и вызов его по расписанию или вручную.

### FX (курсы валют)

- Источник: например ECB для EUR-пар.
- Адаптер → таблица `fx_rate_series`, джоб `fx-daily` (или по парам) и вызов через `POST /v1/admin/ingestion/run?job=fx-daily`.

## Итог

- **Справочник стран**: заполняется при старте из `countries.seed.ts`; при добавлении новой страны — добавить запись в seed и при необходимости в `supportedCountries` на фронте.
- **Данные по странам (ставки, календарь, инфляция, FX)**: добавляются новыми адаптерами и джобами; для каждого типа данных — свой адаптер и вызов `POST .../ingestion/run?job=<jobName>` (или по крону).
