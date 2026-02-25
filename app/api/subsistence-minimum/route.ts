import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getAvailableRegions } from "@shared/subsistence-minimum";
import type { RegionPM } from "@shared/subsistence-minimum";

const DATA_FILE = path.join(process.cwd(), "data", "subsistence-minimum-regions.json");

export const dynamic = "force-dynamic";

type SubsistenceMinimumApiResponse = {
  regions: RegionPM[];
  source: "file" | "builtin";
  updatedAt?: string;
};

function isRegionPM(obj: unknown): obj is RegionPM {
  if (obj == null || typeof obj !== "object") return false;
  const o = obj as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    typeof o.quarters === "object" &&
    o.quarters !== null
  );
}

function isRegionPMArray(arr: unknown): arr is RegionPM[] {
  return Array.isArray(arr) && arr.every(isRegionPM);
}

export async function GET() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as {
        regions?: unknown;
        updatedAt?: string;
      };
      if (isRegionPMArray(parsed.regions) && parsed.regions.length > 0) {
        return NextResponse.json({
          regions: parsed.regions,
          source: "file",
          updatedAt: parsed.updatedAt,
        } satisfies SubsistenceMinimumApiResponse, {
          headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      }
    }
  } catch (err) {
    console.error("subsistence-minimum API: read file", err);
  }

  const regions = getAvailableRegions();
  return NextResponse.json(
    {
      regions,
      source: "builtin",
    } satisfies SubsistenceMinimumApiResponse,
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    }
  );
}
