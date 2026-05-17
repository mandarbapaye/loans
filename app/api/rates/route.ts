import { NextResponse } from "next/server";
import type { RateData } from "@/lib/types";

export const revalidate = 3600; // cache 1h on Vercel

const FALLBACK: RateData = {
  helocRate: 0.0721,
  heloanRate: 0.0736,
  asOf: "2026-05-15",
  source: "Bankrate / Yahoo Finance (national avg, 780+ FICO, <70% CLTV)",
  region: "US national average",
  notes:
    "Fallback baseline embedded at build time. Bay Area, CA 800+ FICO typically lands 0.25-0.75 pp lower; adjust the rate inputs if you have a live quote.",
};

async function fetchBankrate(): Promise<Partial<RateData> | null> {
  try {
    const res = await fetch("https://www.bankrate.com/home-equity/heloc-rates/", {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
        Accept: "text/html",
      },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Extract patterns like "average HELOC rate is 7.21%" or "national average ... 7.36%"
    const helocMatch = html.match(/HELOC[^%]{0,80}?(\d+\.\d{1,2})\s?%/i);
    const heloanMatch = html.match(/home\s+equity\s+loan[^%]{0,80}?(\d+\.\d{1,2})\s?%/i);

    const data: Partial<RateData> = {};
    if (helocMatch) data.helocRate = parseFloat(helocMatch[1]) / 100;
    if (heloanMatch) data.heloanRate = parseFloat(heloanMatch[1]) / 100;
    if (data.helocRate || data.heloanRate) {
      data.asOf = new Date().toISOString().slice(0, 10);
      data.source = "Bankrate (live scrape, national avg)";
    }
    return Object.keys(data).length ? data : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const live = await fetchBankrate();
  const data: RateData = {
    ...FALLBACK,
    ...(live || {}),
  };
  // CA Bay Area 800+ FICO adjustment: roughly -0.30 pp from national avg for excellent credit
  // We surface the *national avg* and let the UI present a "Bay Area, 800+ FICO" suggested rate
  // by applying this adjustment.
  return NextResponse.json({
    ...data,
    suggestedHelocRate: Math.max(0, data.helocRate - 0.003),
    suggestedHeloanRate: Math.max(0, data.heloanRate - 0.003),
    region: live ? "US national average → Bay Area 800+ FICO adjustment applied" : data.region,
  });
}
