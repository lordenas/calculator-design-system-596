#!/usr/bin/env node
/**
 * Парсер ПМ по регионам и соц. группам с dogovor-urist.ru (data2.ajax).
 * Записывает data/subsistence-minimum-regions.json для API /api/subsistence-minimum.
 *
 * Использование: node scripts/fetch-pm-dogovor-urist.mjs
 * Опции: --delay=300 --max-regions=5 (для теста)
 *
 * Соответствие s: 1=per_capita, 2=working, 3=pensioner, 4=child
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "subsistence-minimum-regions.json");
/** 117 СК (алименты) возвращает 404; 1091 ГК (возмещение вреда) отдаёт JSON с date/wage. */
const BASE_URL = "https://dogovor-urist.ru/calculator/indeksatsiya_1091gk/data2.ajax";

const REGION_NAMES = [
  "Российская Федерация (в целом)",
  "Адыгея Республика",
  "Алтай Республика",
  "Алтайский край",
  "Амурская область",
  "Архангельская область",
  "Астраханская область",
  "Башкортостан Республика",
  "Белгородская область",
  "Брянская область",
  "Бурятия Республика",
  "Владимирская область",
  "Волгоградская область",
  "Вологодская область",
  "Воронежская область",
  "Дагестан Республика",
  "Еврейская автономная область",
  "Забайкальский край",
  "Ивановская область",
  "Ингушетия Республика",
  "Иркутская область",
  "Кабардино-Балкарская Республика",
  "Калининградская область",
  "Калмыкия Республика",
  "Калужская область",
  "Камчатский край",
  "Карачаево-Черкесская Республика",
  "Карелия Республика",
  "Кемеровская область",
  "Кировская область",
  "Коми Республика",
  "Костромская область",
  "Краснодарский край",
  "Красноярский край",
  "Крым Республика",
  "Курганская область",
  "Курская область",
  "Ленинградская область",
  "Липецкая область",
  "Магаданская область",
  "Марий Эл Республика",
  "Мордовия Республика",
  "Москва",
  "Московская область",
  "Мурманская область",
  "Ненецкий автономный округ",
  "Нижегородская область",
  "Новгородская область",
  "Новосибирская область",
  "Омская область",
  "Оренбургская область",
  "Орловская область",
  "Пензенская область",
  "Пермский край",
  "Приморский край",
  "Псковская область",
  "Ростовская область",
  "Рязанская область",
  "Самарская область",
  "Санкт-Петербург",
  "Саратовская область",
  "Саха (Якутия) Республика",
  "Сахалинская область",
  "Свердловская область",
  "Севастополь",
  "Северная Осетия-Алания Республика",
  "Смоленская область",
  "Ставропольский край",
  "Тамбовская область",
  "Татарстан Республика",
  "Тверская область",
  "Томская область",
  "Тульская область",
  "Тыва Республика",
  "Тюменская область",
  "Удмуртская Республика",
  "Ульяновская область",
  "Хабаровский край",
  "Хакасия Республика",
  "Ханты-Мансийский автономный округ Югра",
  "Челябинская область",
  "Чеченская Республика",
  "Чувашская Республика",
  "Чукотский автономный округ",
  "Ямало-Ненецкий автономный округ",
  "Ярославская область",
];

const SOCIAL_KEYS = ["per_capita", "working", "pensioner", "child"];

/** id региона: как в shared/subsistence-minimum (federal, 77, 50, 78 для Москвы/МО/СПб). */
function regionIdFromR(r) {
  if (r === 0) return "federal";
  if (r === 42) return "77";
  if (r === 43) return "50";
  if (r === 59) return "78";
  return String(r);
}

/** Дата "DD.MM.YYYY" (первый день квартала) → "YYYY-qN". */
function dateToQuarterId(dateStr) {
  const parts = dateStr.split(".");
  if (parts.length !== 3) return null;
  const d = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const y = parseInt(parts[2], 10);
  if (d !== 1 || Number.isNaN(m) || Number.isNaN(y)) return null;
  const quarter = m === 1 ? 1 : m === 4 ? 2 : m === 7 ? 3 : m === 10 ? 4 : null;
  if (!quarter) return null;
  return `${y}-q${quarter}`;
}

/** Парсинг JSON-ответа data2.ajax: [{ date, wage, law }]. */
function parseResponseJson(text) {
  const values = {};
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  for (const item of data) {
    if (item == null || typeof item.wage !== "number") continue;
    const qid = dateToQuarterId(String(item.date || ""));
    if (qid) values[qid] = item.wage;
  }
  return Object.keys(values).length > 0 ? values : null;
}

function parseQuarterId(text) {
  const match = text.match(/([1-4])\s*кв\.?\s*(\d{4})/i);
  if (!match) return null;
  return `${match[2]}-q${match[1]}`;
}

function parseResponseHtml(html) {
  const values = {};
  const rowRegex = /(\d)\s*кв\.?\s*(\d{4})[^<]*[\s\S]*?(\d[\d\s,]+)/gi;
  let m;
  while ((m = rowRegex.exec(html)) !== null) {
    const quarterId = `${m[2]}-q${m[1]}`;
    const numStr = m[3].replace(/\s|,/g, "");
    const num = parseInt(numStr, 10);
    if (!Number.isNaN(num)) values[quarterId] = num;
  }
  if (Object.keys(values).length > 0) return values;
  const tableRowRegex = /<tr[^>]*>[\s\S]*?(\d)\s*кв\.?\s*(\d{4})[\s\S]*?(\d[\d\s,]+)/gi;
  while ((m = tableRowRegex.exec(html)) !== null) {
    const quarterId = `${m[2]}-q${m[1]}`;
    const numStr = m[3].replace(/\s|,/g, "");
    const num = parseInt(numStr, 10);
    if (!Number.isNaN(num)) values[quarterId] = num;
  }
  return values;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const args = process.argv.slice(2);
const delayMs = parseInt(args.find((a) => a.startsWith("--delay="))?.split("=")[1] || "350", 10);
const maxRegionsArg = args.find((a) => a.startsWith("--max-regions="));
const maxRegions = maxRegionsArg ? parseInt(maxRegionsArg.split("=")[1], 10) : REGION_NAMES.length;

async function fetchOne(r, s) {
  const url = `${BASE_URL}?r=${r}&s=${s}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/json, text/html, */*",
      "User-Agent": "Mozilla/5.0 (compatible; PM-parser/1.0)",
      Referer: "https://dogovor-urist.ru/calculator/indeksatsiya_1091gk/",
    },
  });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.text();
}

async function main() {
  const regions = [];
  const total = Math.min(maxRegions, REGION_NAMES.length) * 4;
  let done = 0;

  for (let r = 0; r < Math.min(maxRegions, REGION_NAMES.length); r++) {
    const quarters = {};
    const name = REGION_NAMES[r];
    const id = regionIdFromR(r);

    for (let s = 1; s <= 4; s++) {
      try {
        const text = await fetchOne(r, s);
        const key = SOCIAL_KEYS[s - 1];
        const values = parseResponseJson(text) || parseResponseHtml(text);
        if (values) {
          for (const [qid, value] of Object.entries(values)) {
            if (!quarters[qid]) quarters[qid] = { per_capita: 0, working: 0, pensioner: 0, child: 0 };
            quarters[qid][key] = value;
          }
        }
        done++;
        process.stdout.write(`\r${done}/${total} r=${r} s=${s} ok   `);
      } catch (err) {
        console.error(`\nr=${r} s=${s} error:`, err.message);
      }
      await sleep(delayMs);
    }

    const quarterIds = Object.keys(quarters).sort((a, b) => a.localeCompare(b));
    const merged = {};
    for (const qid of quarterIds) {
      const q = quarters[qid];
      if (q.per_capita || q.working || q.pensioner || q.child) merged[qid] = q;
    }
    if (Object.keys(merged).length > 0) {
      regions.push({ id, name, quarters: merged });
    }
  }

  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const payload = {
    regions,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), "utf8");
  console.log(`\nWrote ${DATA_FILE} with ${regions.length} regions`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
