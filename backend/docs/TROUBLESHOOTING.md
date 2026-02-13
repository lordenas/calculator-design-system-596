# Backend: устранение неполадок

## `column "country" of relation "policy_rate_series" contains null values`

При старте приложения TypeORM пытается обновить схему (synchronize), но в таблице `policy_rate_series` есть строки с `country IS NULL`, из‑за чего PostgreSQL отклоняет изменение колонки.

**Что сделать:** один раз выполнить скрипт (из корня репо, подставьте свой `DATABASE_URL`):

```bash
psql "$DATABASE_URL" -f backend/scripts/fix-policy-rate-country.sql
```

После этого перезапустите backend. Если в таблице раньше попадали курсы валют вместо ключевой ставки, можно после скрипта очистить таблицу (`TRUNCATE policy_rate_series`) и заново запустить загрузку: `POST /v1/admin/ingestion/run?job=policy-rate-ru`.
