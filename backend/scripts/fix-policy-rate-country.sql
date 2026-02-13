-- 1) Заполнить NULL в policy_rate_series.country (иначе synchronize падает с "contains null values").
-- 2) Опционально: если в таблице лежали курсы валют вместо ставок — очистить и потом заново запустить ingestion.
--
-- Запуск из корня репо:
--   psql "$DATABASE_URL" -f backend/scripts/fix-policy-rate-country.sql

UPDATE policy_rate_series
SET country = 'ru'
WHERE country IS NULL;

-- Опционально: удалить старые неверные данные (курсы вместо ставок) и заново загрузить ключевую ставку:
-- TRUNCATE policy_rate_series;
-- затем: POST /v1/admin/ingestion/run?job=policy-rate-ru
