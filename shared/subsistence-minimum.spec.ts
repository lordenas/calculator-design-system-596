/**
 * Тест расчёта индексации по ст. 117 СК РФ для всех регионов и всех социальных групп.
 * Проверяет, что для каждой пары (регион, группа) расчёт выполняется без ошибок и даёт валидный результат.
 */
import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import {
  getAvailableRegions,
  calculateIndexationScheduleWithRegions,
  type RegionPM,
  type SocialGroup,
} from "./subsistence-minimum";

const FEDERAL_REGION_ID = "federal";
const SOCIAL_GROUPS: SocialGroup[] = ["per_capita", "working", "pensioner", "child"];
const INITIAL_AMOUNT = 22222;
const DECISION_QUARTER = "2014-q1";
const TARGET_QUARTER = "2022-q1";

function loadRegions(): RegionPM[] {
  const builtin = getAvailableRegions();
  const dataPath = path.join(process.cwd(), "data", "subsistence-minimum-regions.json");
  if (fs.existsSync(dataPath)) {
    try {
      const raw = fs.readFileSync(dataPath, "utf8");
      const parsed = JSON.parse(raw) as { regions?: RegionPM[] };
      if (Array.isArray(parsed.regions) && parsed.regions.length > 0) {
        const fromFile = parsed.regions;
        const hasFederal = fromFile.some((r) => r.id === FEDERAL_REGION_ID);
        if (!hasFederal) {
          const federalBuiltin = builtin.find((r) => r.id === FEDERAL_REGION_ID);
          if (federalBuiltin) return [federalBuiltin, ...fromFile];
        }
        return fromFile;
      }
    } catch {
      // fallback to builtin
    }
  }
  return builtin;
}

describe("Индексация алиментов по регионам и соц. группам", () => {
  const regions = loadRegions();
  const federal = regions.find((r) => r.id === FEDERAL_REGION_ID);

  it("загружает список регионов (из файла или builtin)", () => {
    expect(regions.length).toBeGreaterThan(0);
    expect(regions[0]).toHaveProperty("id");
    expect(regions[0]).toHaveProperty("name");
    expect(regions[0]).toHaveProperty("quarters");
  });

  for (const group of SOCIAL_GROUPS) {
    describe(`Социальная группа: ${group}`, () => {
      for (const region of regions) {
        it(`${region.name} (id=${region.id})`, () => {
          const result = calculateIndexationScheduleWithRegions(
            regions,
            FEDERAL_REGION_ID,
            INITIAL_AMOUNT,
            DECISION_QUARTER,
            TARGET_QUARTER,
            region.id,
            group
          );
          expect(result).not.toBeNull();
          if (result) {
            expect(result.initialAmount).toBe(INITIAL_AMOUNT);
            expect(result.finalAmount).toBeGreaterThan(0);
            expect(Array.isArray(result.rows)).toBe(true);
            if (result.rows.length > 0) {
              expect(result.rows[0]).toHaveProperty("quarterId");
              expect(result.rows[0]).toHaveProperty("pmFrom");
              expect(result.rows[0]).toHaveProperty("pmTo");
              expect(result.rows[0]).toHaveProperty("amountAfter");
            }
          }
        });
      }
    });
  }
});
