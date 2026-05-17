import type { AmortResult, HelocInputs, HeloanInputs } from "./types";
import { fmtMoney } from "./amort";

export interface RecommendationInput {
  heloc: { inputs: HelocInputs; result: AmortResult };
  heloan: { inputs: HeloanInputs; result: AmortResult };
}

export interface ScoreBreakdown {
  totalCost: { winner: "HELOC" | "HELOAN" | "tie"; diff: number };
  monthlyBurden: { winner: "HELOC" | "HELOAN" | "tie"; diff: number };
  rateRisk: { winner: "HELOC" | "HELOAN" | "tie"; note: string };
  flexibility: { winner: "HELOC" | "HELOAN" | "tie"; note: string };
}

export interface Recommendation {
  pick: "HELOC" | "HELOAN" | "either";
  score: { heloc: number; heloan: number };
  breakdown: ScoreBreakdown;
  bullets: string[];
}

/**
 * Recommendation logic: weight total cost, monthly cash-flow burden,
 * rate risk, and flexibility. 800+ FICO assumed (no credit-score penalty).
 *
 *   - Total interest paid (weight 35)
 *   - Peak monthly payment during loan life (weight 25)
 *   - Rate risk: HELOC variable vs HELOAN fixed (weight 20)
 *   - Flexibility for unknown renovation costs (weight 20)
 */
export function recommend({ heloc, heloan }: RecommendationInput): Recommendation {
  // Total cost
  const interestDiff = heloan.result.totalInterest - heloc.result.totalInterest;
  const totalCost: ScoreBreakdown["totalCost"] = {
    winner:
      Math.abs(interestDiff) < 500
        ? "tie"
        : interestDiff > 0
          ? "HELOC"
          : "HELOAN",
    diff: Math.abs(interestDiff),
  };

  // Peak monthly burden (worst case — HELOC repay-phase first payment usually larger than draw)
  const helocPeak = Math.max(
    heloc.result.firstMonthPayment,
    heloc.result.repayPhaseFirstPayment ?? 0,
  );
  const heloanPeak = heloan.result.firstMonthPayment;
  const burdenDiff = heloanPeak - helocPeak;
  const monthlyBurden: ScoreBreakdown["monthlyBurden"] = {
    winner:
      Math.abs(burdenDiff) < 50
        ? "tie"
        : burdenDiff > 0
          ? "HELOC"
          : "HELOAN",
    diff: Math.abs(burdenDiff),
  };

  // Rate risk
  const helocHasRateChanges = heloc.inputs.rateChanges.length > 0;
  const rateRisk: ScoreBreakdown["rateRisk"] = {
    winner: "HELOAN",
    note: helocHasRateChanges
      ? "HELOC modeled with rate-change scenario; HELOAN is fixed so it is unaffected by rate moves."
      : "HELOC rates are variable (typically Prime + margin); HELOAN is fixed for the full term.",
  };

  // Flexibility
  const fullyDrawnDay1 = heloc.inputs.initialDraw >= heloc.inputs.creditLimit * 0.95;
  const flexibility: ScoreBreakdown["flexibility"] = {
    winner: fullyDrawnDay1 ? "tie" : "HELOC",
    note: fullyDrawnDay1
      ? "HELOC is modeled as fully drawn upfront, neutralizing the flexibility advantage."
      : "HELOC lets you draw funds as renovation costs come in, only paying interest on what you've borrowed. HELOAN disburses the full lump sum on day 1, so you pay interest on idle cash.",
  };

  // Score: each lever contributes weighted points to the winner.
  const weights = { cost: 35, burden: 25, rate: 20, flex: 20 };
  let helocScore = 0;
  let heloanScore = 0;
  const award = (winner: "HELOC" | "HELOAN" | "tie" | "either", w: number) => {
    if (winner === "HELOC") helocScore += w;
    else if (winner === "HELOAN") heloanScore += w;
    else if (winner === "tie") {
      helocScore += w / 2;
      heloanScore += w / 2;
    }
  };
  award(totalCost.winner, weights.cost);
  award(monthlyBurden.winner, weights.burden);
  award(rateRisk.winner, weights.rate);
  award(flexibility.winner, weights.flex);

  const pick: Recommendation["pick"] =
    Math.abs(helocScore - heloanScore) < 5
      ? "either"
      : helocScore > heloanScore
        ? "HELOC"
        : "HELOAN";

  // Build narrative bullets
  const bullets: string[] = [];
  bullets.push(
    `Total interest: HELOC ${fmtMoney(heloc.result.totalInterest)} vs HELOAN ${fmtMoney(heloan.result.totalInterest)} (${totalCost.winner === "tie" ? "essentially the same" : `${totalCost.winner} saves ${fmtMoney(totalCost.diff)}`}).`,
  );
  bullets.push(
    `Peak monthly payment: HELOC ${fmtMoney(helocPeak)} ${
      heloc.result.repayPhaseFirstPayment
        ? `(jumps from ~${fmtMoney(heloc.result.firstMonthPayment)} during draw to ${fmtMoney(heloc.result.repayPhaseFirstPayment)} when repayment starts)`
        : ""
    } vs HELOAN ${fmtMoney(heloanPeak)} (level for the full term).`,
  );
  bullets.push(rateRisk.note);
  bullets.push(flexibility.note);

  if (pick === "HELOC") {
    bullets.push(
      "**Lean HELOC**: the flexibility to draw as costs materialize plus the lower up-front payment outweigh the rate-risk downside for your inputs.",
    );
  } else if (pick === "HELOAN") {
    bullets.push(
      "**Lean HELOAN**: payment certainty and lower total cost (given the rate scenario you modeled) tip the scale for your inputs.",
    );
  } else {
    bullets.push(
      "**Toss-up**: the two options score within ~5 points. Decide on the qualitative factor that matters most to you (predictability vs flexibility).",
    );
  }

  return {
    pick,
    score: { heloc: helocScore, heloan: heloanScore },
    breakdown: { totalCost, monthlyBurden, rateRisk, flexibility },
    bullets,
  };
}
