import { NextResponse } from "next/server";
import type { RateAdjustment, RateData } from "@/lib/types";

export const revalidate = 3600; // cache 1h on Vercel

const NATIONAL_FALLBACK = {
  helocRate: 0.0721,
  heloanRate: 0.0736,
  asOf: "2026-05-15",
  source: "Bankrate / Yahoo Finance (national avg, 780+ FICO, <70% CLTV)",
};

/**
 * Credit-score → rate-spread adjustment (additive, in decimal).
 * Lenders price tiers in roughly 20–40 point bands; values here reflect
 * typical observed pricing spreads vs the 780+ national-average baseline.
 */
function creditScoreAdjustment(score: number): RateAdjustment {
  if (score >= 800) {
    return {
      label: `Excellent credit (${score}): -0.30 pp`,
      helocDelta: -0.003,
      heloanDelta: -0.003,
    };
  }
  if (score >= 760) {
    return {
      label: `Very good credit (${score}): -0.15 pp`,
      helocDelta: -0.0015,
      heloanDelta: -0.0015,
    };
  }
  if (score >= 720) {
    return {
      label: `Good credit (${score}): baseline`,
      helocDelta: 0,
      heloanDelta: 0,
    };
  }
  if (score >= 680) {
    return {
      label: `Fair credit (${score}): +0.50 pp`,
      helocDelta: 0.005,
      heloanDelta: 0.005,
    };
  }
  if (score >= 640) {
    return {
      label: `Below average (${score}): +1.25 pp`,
      helocDelta: 0.0125,
      heloanDelta: 0.0125,
    };
  }
  return {
    label: `Poor credit (${score}): +2.50 pp; many lenders will decline`,
    helocDelta: 0.025,
    heloanDelta: 0.025,
  };
}

/**
 * State-level adjustment. HELOC/HELOAN rates aren't strongly state-varied,
 * but competition is heavier in high-cost / high-equity markets — borrowers
 * there tend to get slightly better pricing.
 */
const HIGH_COMPETITION_STATES = new Set([
  "CA",
  "NY",
  "MA",
  "WA",
  "CO",
  "IL",
  "NJ",
  "VA",
  "CT",
  "DC",
]);
const SLIGHT_DISCOUNT_STATES = new Set(["TX", "FL", "AZ", "GA", "NC", "OR"]);

function stateAdjustment(state: string): RateAdjustment {
  const s = state.toUpperCase();
  if (HIGH_COMPETITION_STATES.has(s)) {
    return {
      label: `${s}: high-competition market, -0.10 pp`,
      helocDelta: -0.001,
      heloanDelta: -0.001,
    };
  }
  if (SLIGHT_DISCOUNT_STATES.has(s)) {
    return {
      label: `${s}: competitive market, -0.05 pp`,
      helocDelta: -0.0005,
      heloanDelta: -0.0005,
    };
  }
  return {
    label: `${s}: national-average pricing`,
    helocDelta: 0,
    heloanDelta: 0,
  };
}

async function fetchBankrate(): Promise<{
  helocRate?: number;
  heloanRate?: number;
  asOf?: string;
  source?: string;
} | null> {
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
    const helocMatch = html.match(/HELOC[^%]{0,80}?(\d+\.\d{1,2})\s?%/i);
    const heloanMatch = html.match(/home\s+equity\s+loan[^%]{0,80}?(\d+\.\d{1,2})\s?%/i);
    const out: { helocRate?: number; heloanRate?: number; asOf?: string; source?: string } = {};
    if (helocMatch) out.helocRate = parseFloat(helocMatch[1]) / 100;
    if (heloanMatch) out.heloanRate = parseFloat(heloanMatch[1]) / 100;
    if (out.helocRate || out.heloanRate) {
      out.asOf = new Date().toISOString().slice(0, 10);
      out.source = "Bankrate (live scrape, national avg)";
    }
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const state = (url.searchParams.get("state") || "CA").slice(0, 2).toUpperCase();
  const scoreRaw = parseInt(url.searchParams.get("creditScore") || "800", 10);
  const creditScore = Number.isFinite(scoreRaw) ? scoreRaw : 800;

  const live = await fetchBankrate();
  const baseHeloc = live?.helocRate ?? NATIONAL_FALLBACK.helocRate;
  const baseHeloan = live?.heloanRate ?? NATIONAL_FALLBACK.heloanRate;
  const asOf = live?.asOf ?? NATIONAL_FALLBACK.asOf;
  const source = live?.source ?? NATIONAL_FALLBACK.source;

  const adjustments: RateAdjustment[] = [
    {
      label: `National avg baseline: HELOC ${(baseHeloc * 100).toFixed(2)}% / HELOAN ${(baseHeloan * 100).toFixed(2)}%`,
      helocDelta: 0,
      heloanDelta: 0,
    },
    creditScoreAdjustment(creditScore),
    stateAdjustment(state),
  ];

  const totalHelocDelta = adjustments.reduce((s, a) => s + a.helocDelta, 0);
  const totalHeloanDelta = adjustments.reduce((s, a) => s + a.heloanDelta, 0);
  const suggestedHelocRate = Math.max(0.005, baseHeloc + totalHelocDelta);
  const suggestedHeloanRate = Math.max(0.005, baseHeloan + totalHeloanDelta);

  const data: RateData = {
    helocRate: baseHeloc,
    heloanRate: baseHeloan,
    suggestedHelocRate,
    suggestedHeloanRate,
    asOf,
    source,
    region: `${state}${live ? " (live national avg + adjustments)" : " (fallback baseline + adjustments)"}`,
    adjustments,
    notes:
      "Adjustments are heuristics based on typical lender pricing tiers and market competition. Actual quotes vary; always confirm with a lender.",
  };
  return NextResponse.json(data);
}
