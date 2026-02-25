#!/usr/bin/env node
/**
 * Generates OG images (1200×630) for default, each calculator, and each category,
 * per locale. Run: pnpm run generate:og (or npm run generate:og)
 * Output: public/og-default-<lang>.png, public/og-<calculatorId>-<lang>.png, public/og-category-<categoryId>-<lang>.png
 * Optional: put public/logo.png for logo; otherwise a simple "C" badge is drawn.
 */

import { createCanvas, loadImage } from "canvas";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const LOCALES_DIR = path.join(PUBLIC, "locales");
const LOGO_PATH = path.join(PUBLIC, "logo.png");

const WIDTH = 1200;
const HEIGHT = 630;
const PADDING = 72;
const SUBTITLE_MAX_LEN = 100;
const SITE_NAME = "calcify-hub.com";
const LOGO_SIZE = 56;
const LOGO_TOP = 56;
const SITE_NAME_FONT = "22px Arial, sans-serif";
const TITLE_FONT = "bold 56px Arial, sans-serif";
const SUBTITLE_FONT = "28px Arial, sans-serif";

const SUPPORTED_LANGUAGES = [
  "en",
  "ru",
  "fr",
  "de",
  "ar",
  "pes",
  "pl",
  "uk",
  "es",
  "pt",
  "nl",
  "sv",
];

const CALCULATOR_IDS = [
  "mortgage",
  "salary",
  "loan",
  "tax-return",
  "investment",
  "credit-early-repayment",
  "refinancing",
  "microloan",
  "inflation",
  "vat",
  "ndfl",
  "peni",
  "property-deduction",
  "property-sale-tax",
  "loan-interest",
  "gk395",
  "penalty-contract",
  "penalty-ddu",
  "unused-vacation",
  "deposit",
  "osago",
  "transport-tax",
  "rastamozhka-auto",
  "auto-loan",
  "fuel-consumption",
  "insurance-tenure",
  "subsistence-minimum",
  "alimony-indexation",
];

const CATEGORY_IDS = [
  "finance",
  "taxes",
  "salary",
  "investments",
  "business",
  "home",
  "automotive",
  "legal",
];

const CALCULATOR_FALLBACKS = {
  mortgage: {
    name: "Mortgage Calculator",
    description:
      "Calculate mortgage payments, amortization schedules, and interest with our free mortgage calculator.",
  },
  salary: {
    name: "Salary Calculator",
    description:
      "Calculate your take-home pay, taxes, and deductions with our free salary calculator.",
  },
  loan: {
    name: "Loan Calculator",
    description:
      "Calculate loan payments, total interest, and amortization schedules for any loan.",
  },
  "tax-return": {
    name: "Tax Return Calculator",
    description:
      "Estimate your tax return and refund amount with our free tax calculator.",
  },
  investment: {
    name: "Investment Calculator",
    description:
      "Calculate investment returns, compound interest, and portfolio growth projections.",
  },
  "credit-early-repayment": {
    name: "Credit Calculator with Early Repayment",
    description:
      "Calculate loan payments with early repayments, rate changes, and holiday adjustments.",
  },
  refinancing: {
    name: "Refinancing Calculator",
    description:
      "Calculate refinancing savings: compare current loan payments and interest with new terms.",
  },
  microloan: {
    name: "Microloan Calculator",
    description:
      "Calculate microloan or payday loan interest, overdue penalties, and total amount to repay.",
  },
  inflation: {
    name: "Inflation Calculator",
    description:
      "Calculate inflation over a period, price change, and savings depreciation using World Bank data.",
  },
  vat: {
    name: "VAT Calculator",
    description: "Calculate VAT or sales tax: add or exclude tax by country.",
  },
  ndfl: {
    name: "Калькулятор НДФЛ",
    description:
      "Бесплатный калькулятор НДФЛ по НК РФ: прогрессивная шкала с 2025 года.",
  },
  peni: {
    name: "Калькулятор пеней онлайн",
    description:
      "Бесплатный калькулятор пеней: штраф за просрочку налогов и взносов, пени за ЖКХ, компенсация за задержку зарплаты.",
  },
  "property-deduction": {
    name: "Калькулятор имущественного вычета",
    description:
      "Расчёт налогового вычета при покупке квартиры: лимит 2 млн ₽, возврат НДФЛ до 260 000 ₽.",
  },
  "property-sale-tax": {
    name: "Калькулятор налога с продажи квартиры",
    description:
      "Расчёт НДФЛ с продажи квартиры: срок владения, вычет 1 млн ₽, кадастровая стоимость.",
  },
  "loan-interest": {
    name: "Калькулятор процентов по договору займа",
    description:
      "Расчёт процентов по займу (ст. 809 ГК РФ): смена ставки, досрочные выплаты, увеличение долга.",
  },
  gk395: {
    name: "Калькулятор процентов по статье 395 ГК РФ",
    description:
      "Расчёт процентов за пользование чужими средствами по ключевой ставке ЦБ РФ: период, исключения, частичные оплаты, увеличение долга.",
  },
  "penalty-contract": {
    name: "Калькулятор неустойки по договору",
    description:
      "Расчёт неустойки по договору: календарные или рабочие дни, ставка в % годовых, % в день или твёрдая сумма, лимит, исключения, выплаты.",
  },
  "penalty-ddu": {
    name: "Калькулятор неустойки по ДДУ",
    description:
      "Расчёт неустойки по ДДУ (214-ФЗ): физлицо 1/150, юрлицо 1/300 ключевой ставки, моратории, ст. 193 ГК.",
  },
  "unused-vacation": {
    name: "Калькулятор неиспользуемого отпуска",
    description:
      "Расчёт дней неиспользованного отпуска и компенсации при увольнении по ТК РФ: 28 дней в год, исключаемые периоды.",
  },
  deposit: {
    name: "Калькулятор вкладов",
    description:
      "Расчёт процентов по вкладу с капитализацией, пополнениями, снятиями и налогом на доход.",
  },
  osago: {
    name: "Калькулятор ОСАГО",
    description:
      "Расчёт стоимости полиса ОСАГО по базовому тарифу и коэффициентам: КТ, КМ, КВС, КО, КС и КБМ.",
  },
  "transport-tax": {
    name: "Калькулятор транспортного налога",
    description:
      "Расчёт транспортного налога по региону РФ, мощности двигателя, периоду владения и повышающему коэффициенту.",
  },
  "rastamozhka-auto": {
    name: "Калькулятор растаможки автомобилей",
    description:
      "Расчёт таможенного сбора, пошлины, утильсбора, акциза и НДС при ввозе автомобиля в РФ.",
  },
  "auto-loan": {
    name: "Auto Loan Calculator",
    description:
      "Calculate monthly car loan payments, overpayment, and full repayment schedule.",
  },
  "fuel-consumption": {
    name: "Калькулятор расхода топлива",
    description:
      "Расчёт расхода топлива за поездку и среднего расхода на 100 км. Два режима: по расходу и расстоянию или по расстоянию и объёму заправки.",
  },
  "insurance-tenure": {
    name: "Калькулятор страхового стажа",
    description:
      "Онлайн расчёт страхового стажа по трудовой книжке и дополнительным периодам; процент оплаты больничного 60/80/100%.",
  },
  "subsistence-minimum": {
    name: "Калькулятор расчёта суммы, кратной прожиточному минимуму в регионе",
    description:
      "Расчёт индексации алиментов по ст. 117 СК РФ: сумма кратная ПМ по региону и кварталу.",
  },
  "alimony-indexation": {
    name: "Калькулятор расчёта индексации алиментов (ст. 117 СК РФ)",
    description:
      "Расчёт индексации алиментов по уровню прожиточного минимума с 01.12.2011, подробная таблица по кварталам.",
  },
};

const CATEGORY_FALLBACKS = {
  finance: {
    name: "Finance",
    description: "Loan, mortgage, and investment calculators",
  },
  taxes: { name: "Taxes", description: "Tax calculations and deductions" },
  salary: {
    name: "Salary",
    description: "Salary and income calculations",
  },
  investments: {
    name: "Investments",
    description: "Investment and portfolio analysis",
  },
  business: {
    name: "Business",
    description: "Business and accounting tools",
  },
  home: {
    name: "Home & Life",
    description: "Everyday household calculations",
  },
  automotive: {
    name: "Automotive",
    description: "Vehicle insurance and ownership calculators",
  },
  legal: {
    name: "Юридические",
    description: "Юридические расчёты: индексация алиментов, сумма кратная ПМ по ст. 117 СК РФ",
  },
};

function truncate(str, maxLen) {
  if (!str || str.length <= maxLen) return str ?? "";
  return str.slice(0, maxLen - 3).trim() + "...";
}

function loadLocale(lang) {
  const p = path.join(LOCALES_DIR, lang, "common.json");
  if (!fs.existsSync(p)) return {};
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return {};
  }
}

function get(obj, keyPath, fallback) {
  const keys = keyPath.split(".");
  let v = obj;
  for (const k of keys) {
    v = v?.[k];
    if (v === undefined) return fallback ?? "";
  }
  return typeof v === "string" ? v : (fallback ?? "");
}

function drawLogoPlaceholder(ctx) {
  const x = PADDING;
  const y = LOGO_TOP;
  const size = LOGO_SIZE;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 32px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("C", x + size / 2, y + size / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

async function generateOgImage({ title, subtitle, outputPath, logoImage }) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const maxTextWidth = WIDTH - 2 * PADDING;
  const sub = truncate(subtitle, SUBTITLE_MAX_LEN);

  if (logoImage) {
    ctx.drawImage(logoImage, PADDING, LOGO_TOP, LOGO_SIZE, LOGO_SIZE);
  } else {
    drawLogoPlaceholder(ctx);
  }

  ctx.fillStyle = "#64748b";
  ctx.font = SITE_NAME_FONT;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const siteNameY = LOGO_TOP + LOGO_SIZE / 2 + 8;
  ctx.fillText(SITE_NAME, PADDING + LOGO_SIZE + 16, siteNameY);

  const contentTop = LOGO_TOP + LOGO_SIZE + 48;
  ctx.fillStyle = "#0f172a";
  ctx.font = TITLE_FONT;
  const titleY = contentTop + 50;
  wrapTextLeft(ctx, title, PADDING, titleY, maxTextWidth, 64);

  ctx.fillStyle = "#475569";
  ctx.font = SUBTITLE_FONT;
  const subY = titleY + 100;
  wrapTextLeft(ctx, sub, PADDING, subY, maxTextWidth, 36);

  const outFile = path.join(PUBLIC, `${outputPath}.png`);
  const buffer = canvas.toBuffer("image/png");
  fs.writeFileSync(outFile, buffer);
  console.log("Written:", outFile);
}

function wrapTextLeft(ctx, text, xLeft, yStart, maxWidth, lineHeight) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    const m = ctx.measureText(test);
    if (m.width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => {
    ctx.fillText(l, xLeft, yStart + i * lineHeight);
  });
}

async function main() {
  console.log("Generating OG images...");
  let logoImage = null;
  if (fs.existsSync(LOGO_PATH)) {
    try {
      logoImage = await loadImage(LOGO_PATH);
    } catch (e) {
      console.warn("Could not load logo.png, using placeholder:", e.message);
    }
  }

  for (const lang of SUPPORTED_LANGUAGES) {
    const common = loadLocale(lang);
    const siteName = get(common, "seo.home.siteName", "Calcus");
    const calculatorsLabel = get(common, "nav.calculators", "Calculators");

    await generateOgImage({
      title: siteName,
      subtitle: calculatorsLabel,
      outputPath: `og-default-${lang}`,
      logoImage,
    });

    for (const id of CALCULATOR_IDS) {
      const name =
        get(common, `calculatorNames.${id}`, null) ||
        CALCULATOR_FALLBACKS[id]?.name ||
        id;
      const desc =
        get(common, `calculatorDescriptions.${id}`, null) ||
        CALCULATOR_FALLBACKS[id]?.description ||
        "";
      await generateOgImage({
        title: name,
        subtitle: desc,
        outputPath: `og-${id}-${lang}`,
        logoImage,
      });
    }

    for (const id of CATEGORY_IDS) {
      const name =
        get(common, `category.${id}`, null) ||
        CATEGORY_FALLBACKS[id]?.name ||
        id;
      const desc =
        get(common, `categoryDescription.${id}`, null) ||
        CATEGORY_FALLBACKS[id]?.description ||
        "";
      await generateOgImage({
        title: name,
        subtitle: desc,
        outputPath: `og-category-${id}-${lang}`,
        logoImage,
      });
    }
  }
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
