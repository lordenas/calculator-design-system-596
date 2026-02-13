import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import type { KeyRateApiResponse } from "@shared/peni";
import type { PolicyRateResponse } from "@shared/backend-api-v1";

const DATA_FILE = path.join(process.cwd(), "data", "key-rate-ru.json");

export const dynamic = "force-dynamic";

function getBackendBaseUrl(): string {
  return (
    process.env.BACKEND_URL ??
    process.env.NEXT_PUBLIC_BACKEND_URL ??
    "http://localhost:3001"
  ).replace(/\/$/, "");
}

function mapPolicyRateToKeyRateResponse(data: PolicyRateResponse): KeyRateApiResponse {
  return {
    updatedAt: data.meta?.asOf ?? new Date().toISOString(),
    rates: Array.isArray(data.rates) ? data.rates : [],
  };
}

export async function GET() {
  try {
    const base = getBackendBaseUrl();
    const currentYear = new Date().getFullYear();
    const from = "2013-01-01";
    const to = `${currentYear + 2}-12-31`;
    const backendRes = await fetch(
      `${base}/v1/rates/policy?country=ru&from=${from}&to=${to}`,
      { cache: "no-store" },
    );
    if (backendRes.ok) {
      const backendData = (await backendRes.json()) as PolicyRateResponse;
      const mapped = mapPolicyRateToKeyRateResponse(backendData);
      if (Array.isArray(mapped.rates) && mapped.rates.length > 0) {
        return NextResponse.json(mapped, {
          headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      }
    }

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
