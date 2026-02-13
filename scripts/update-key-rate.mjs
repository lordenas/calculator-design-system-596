#!/usr/bin/env node
/**
 * Обновляет data/key-rate-ru.json — история ключевой ставки ЦБ РФ.
 * Запуск: pnpm run update-key-rate
 * В dev для актуализации ставок запускайте по необходимости или раз в день.
 *
 * Сначала пробует загрузить данные с API ЦБ (XML); при ошибке пишет встроенный архив.
 * API ЦБ: https://www.cbr.ru/statistics/data-service/
 */

import fs from "fs";
import path from "path";
import https from "https";

const OUT_DIR = path.join(process.cwd(), "data");
const OUT_FILE = path.join(OUT_DIR, "key-rate-ru.json");

/** Встроенный архив ключевой ставки (даты изменений, % годовых) — fallback при недоступности API */
const FALLBACK_RATES = [
  { date: "2013-09-13", value: 5.5 },
  { date: "2014-03-03", value: 5.5 },
  { date: "2014-04-25", value: 7.5 },
  { date: "2014-07-25", value: 8 },
  { date: "2014-10-31", value: 9.5 },
  { date: "2015-03-13", value: 14 },
  { date: "2015-07-31", value: 11 },
  { date: "2016-06-10", value: 10.5 },
  { date: "2016-09-16", value: 10 },
  { date: "2017-03-24", value: 9.75 },
  { date: "2017-05-02", value: 9.25 },
  { date: "2017-06-16", value: 9 },
  { date: "2017-09-15", value: 8.5 },
  { date: "2017-10-27", value: 8.25 },
  { date: "2017-12-15", value: 7.75 },
  { date: "2018-02-09", value: 7.5 },
  { date: "2018-03-23", value: 7.25 },
  { date: "2018-09-14", value: 7.5 },
  { date: "2018-12-14", value: 7.75 },
  { date: "2019-06-14", value: 7.5 },
  { date: "2019-07-26", value: 7.25 },
  { date: "2019-09-06", value: 7 },
  { date: "2019-10-25", value: 6.5 },
  { date: "2020-02-07", value: 6 },
  { date: "2020-04-24", value: 5.5 },
  { date: "2020-07-24", value: 4.25 },
  { date: "2021-03-19", value: 4.5 },
  { date: "2021-04-23", value: 5 },
  { date: "2021-06-11", value: 5.5 },
  { date: "2021-07-23", value: 6.5 },
  { date: "2021-09-10", value: 6.75 },
  { date: "2021-10-22", value: 7.5 },
  { date: "2021-12-17", value: 8.5 },
  { date: "2022-02-28", value: 20 },
  { date: "2022-04-08", value: 17 },
  { date: "2022-05-26", value: 11 },
  { date: "2022-06-10", value: 9.5 },
  { date: "2022-07-22", value: 8 },
  { date: "2022-09-16", value: 7.5 },
  { date: "2022-10-28", value: 7.5 },
  { date: "2023-06-09", value: 7.5 },
  { date: "2023-07-21", value: 8.5 },
  { date: "2023-08-15", value: 12 },
  { date: "2023-09-15", value: 13 },
  { date: "2023-10-27", value: 15 },
  { date: "2023-12-15", value: 16 },
  { date: "2024-07-26", value: 18 },
  { date: "2024-09-13", value: 19 },
  { date: "2024-10-25", value: 21 },
  { date: "2025-07-21", value: 18 },
  { date: "2025-09-15", value: 17 },
  { date: "2025-10-27", value: 16.5 },
  { date: "2025-12-22", value: 16 },
];

function parseCbrXml(xml) {
  const rates = [];
  const re =
    /<Record\s+Date="(\d{2})\.(\d{2})\.(\d{4})"[^>]*>[\s\S]*?<Value>([\d,]+)<\/Value>/gi;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const [, day, month, year, valStr] = m;
    const value = parseFloat(valStr.replace(",", "."));
    if (!Number.isNaN(value)) {
      rates.push({ date: `${year}-${month}-${day}`, value });
    }
  }
  return rates.length > 0 ? rates : null;
}

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const opts = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: "GET",
    };
    https
      .get(url, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          fetchUrl(res.headers.location).then(resolve).catch(reject);
          return;
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      })
      .on("error", reject);
  });
}

async function fetchCbrKeyRate() {
  const from = "01/01/2013";
  const to = "31/12/2030";
  const url = `https://www.cbr.ru/scripts/XML_dynamic.asp?date_req1=${from}&date_req2=${to}&VAL_NM_RQ=R01235`;
  try {
    const xml = await fetchUrl(url);
    const rates = parseCbrXml(xml);
    if (rates && rates.length > 0) {
      rates.sort((a, b) => a.date.localeCompare(b.date));
      return rates;
    }
  } catch (err) {
    console.warn("CBR fetch failed, using fallback:", err.message);
  }
  return null;
}

async function main() {
  let rates = await fetchCbrKeyRate();
  if (!rates || rates.length === 0) {
    rates = FALLBACK_RATES;
  }
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }
  const payload = {
    updatedAt: new Date().toISOString(),
    rates,
  };
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Written ${rates.length} key rate entries to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
