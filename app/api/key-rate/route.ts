import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import type { KeyRateApiResponse } from "@shared/peni";

const DATA_FILE = path.join(process.cwd(), "data", "key-rate-ru.json");

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const data = JSON.parse(raw) as KeyRateApiResponse;
    if (!data.rates || !Array.isArray(data.rates)) {
      return NextResponse.json(
        { error: "Invalid key rate data" },
        { status: 500 }
      );
    }
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    console.error("key-rate API:", err);
    return NextResponse.json(
      { error: "Key rate data unavailable" },
      { status: 503 }
    );
  }
}
