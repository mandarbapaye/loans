import type {
  AmortResult,
  AmortRow,
  HelocInputs,
  HeloanInputs,
  RateChange,
} from "./types";

/**
 * Look up the rate in effect for a given absolute month (1-indexed from loan start),
 * given a starting rate and an ordered list of rate-change events.
 */
function rateForMonth(
  baseAnnualRate: number,
  rateChanges: RateChange[],
  month: number,
): number {
  let r = baseAnnualRate;
  for (const change of rateChanges) {
    if (month >= change.month) r = change.newAnnualRate;
    else break;
  }
  return r;
}

/**
 * Standard amortizing payment formula. Returns the level monthly payment
 * for a fully-amortizing loan at the given monthly rate over n months.
 */
function levelPayment(balance: number, monthlyRate: number, months: number): number {
  if (months <= 0) return 0;
  if (monthlyRate === 0) return balance / months;
  const f = Math.pow(1 + monthlyRate, months);
  return (balance * monthlyRate * f) / (f - 1);
}

export function simulateHeloc(input: HelocInputs): AmortResult {
  const sortedDraws = [...input.drawEvents].sort((a, b) => a.month - b.month);
  const sortedRateChanges = [...input.rateChanges].sort(
    (a, b) => a.month - b.month,
  );

  const rows: AmortRow[] = [];
  let balance = Math.max(0, input.initialDraw);
  const drawMonths = input.drawYears * 12;
  const repayMonths = input.repayYears * 12;
  let firstMonthPayment = 0;
  let repayPhaseFirstPayment: number | null = null;
  let maxBalance = balance;

  // === DRAW PHASE (interest-only + optional extra principal + scheduled draws) ===
  for (let m = 1; m <= drawMonths; m++) {
    if (balance <= 0.01 && sortedDraws.every((d) => d.month < m)) {
      // Line is paid down and no more draws scheduled; still keep advancing time
      // to repect calendar but rows = 0
    }
    const annualRate = rateForMonth(input.annualRate, sortedRateChanges, m);
    const mr = annualRate / 12;

    // Process additional draw at start of month
    const draw = sortedDraws
      .filter((d) => d.month === m)
      .reduce((s, d) => s + Math.max(0, d.amount), 0);
    if (draw > 0) {
      const newBalance = balance + draw;
      // Cap at credit limit
      balance = Math.min(newBalance, input.creditLimit);
    }

    const startingBalance = balance;
    const interest = startingBalance * mr;

    // Scheduled payment during draw is interest-only
    const scheduledPrincipal = 0;
    let extraPrincipal = Math.min(input.drawExtraPrincipal, startingBalance);
    if (extraPrincipal < 0) extraPrincipal = 0;

    const totalPayment = interest + scheduledPrincipal + extraPrincipal;
    const endingBalance = Math.max(0, startingBalance - extraPrincipal);

    if (m === 1) firstMonthPayment = totalPayment;
    if (endingBalance > maxBalance) maxBalance = endingBalance;
    if (startingBalance > maxBalance) maxBalance = startingBalance;

    rows.push({
      month: m,
      year: Math.ceil(m / 12),
      phase: "draw",
      startingBalance,
      draw,
      interest,
      scheduledPrincipal,
      extraPrincipal,
      totalPayment,
      endingBalance,
      annualRate,
    });

    balance = endingBalance;
  }

  // === REPAY PHASE (P&I fully amortizing over repayYears) ===
  // Compute the *initial* scheduled payment based on the balance + rate at start of repay.
  // If a rate change occurs mid-repayment, we recompute the level payment over remaining months.
  let scheduledPayment = 0;
  let lastRateUsedForPayment = -1;

  for (let i = 1; i <= repayMonths; i++) {
    const m = drawMonths + i;
    const annualRate = rateForMonth(input.annualRate, sortedRateChanges, m);
    const mr = annualRate / 12;

    if (balance <= 0.01) break;

    // Recompute payment if rate changed or first iteration
    if (annualRate !== lastRateUsedForPayment) {
      const monthsRemaining = repayMonths - (i - 1);
      scheduledPayment = levelPayment(balance, mr, monthsRemaining);
      lastRateUsedForPayment = annualRate;
    }

    const startingBalance = balance;
    const interest = startingBalance * mr;
    let scheduledPrincipal = Math.max(0, scheduledPayment - interest);
    if (scheduledPrincipal > startingBalance) scheduledPrincipal = startingBalance;

    let extraPrincipal = 0; // HELOC repay phase: no separate extra in this version; could be added
    const remainingAfterScheduled = startingBalance - scheduledPrincipal;
    if (remainingAfterScheduled < 0) {
      scheduledPrincipal = startingBalance;
      extraPrincipal = 0;
    }

    const totalPayment = interest + scheduledPrincipal + extraPrincipal;
    const endingBalance = Math.max(0, startingBalance - scheduledPrincipal - extraPrincipal);

    if (i === 1) repayPhaseFirstPayment = totalPayment;

    rows.push({
      month: m,
      year: Math.ceil(m / 12),
      phase: "repay",
      startingBalance,
      draw: 0,
      interest,
      scheduledPrincipal,
      extraPrincipal,
      totalPayment,
      endingBalance,
      annualRate,
    });

    balance = endingBalance;
    if (balance <= 0.01) break;
  }

  const totalInterest = rows.reduce((s, r) => s + r.interest, 0);
  const totalPrincipal = rows.reduce(
    (s, r) => s + r.scheduledPrincipal + r.extraPrincipal,
    0,
  );
  const totalPayments = rows.reduce((s, r) => s + r.totalPayment, 0);

  return {
    rows,
    totalInterest,
    totalPrincipal,
    totalPayments,
    monthsToPayoff: rows.length,
    maxBalance,
    firstMonthPayment,
    repayPhaseFirstPayment,
  };
}

export function simulateHeloan(input: HeloanInputs): AmortResult {
  const sortedRateChanges = [...input.rateChanges].sort(
    (a, b) => a.month - b.month,
  );
  const rows: AmortRow[] = [];
  const totalMonths = input.termYears * 12;
  let balance = input.principal;
  let lastRateUsedForPayment = -1;
  let scheduledPayment = 0;
  let firstMonthPayment = 0;

  for (let m = 1; m <= totalMonths; m++) {
    if (balance <= 0.01) break;
    const annualRate = rateForMonth(input.annualRate, sortedRateChanges, m);
    const mr = annualRate / 12;

    if (annualRate !== lastRateUsedForPayment) {
      const monthsRemaining = totalMonths - (m - 1);
      scheduledPayment = levelPayment(balance, mr, monthsRemaining);
      lastRateUsedForPayment = annualRate;
    }

    const startingBalance = balance;
    const interest = startingBalance * mr;
    let scheduledPrincipal = Math.max(0, scheduledPayment - interest);
    if (scheduledPrincipal > startingBalance) scheduledPrincipal = startingBalance;

    let extraPrincipal = Math.min(
      input.extraPrincipal,
      Math.max(0, startingBalance - scheduledPrincipal),
    );
    if (extraPrincipal < 0) extraPrincipal = 0;

    const totalPayment = interest + scheduledPrincipal + extraPrincipal;
    const endingBalance = Math.max(
      0,
      startingBalance - scheduledPrincipal - extraPrincipal,
    );

    if (m === 1) firstMonthPayment = totalPayment;

    rows.push({
      month: m,
      year: Math.ceil(m / 12),
      phase: "repay",
      startingBalance,
      draw: 0,
      interest,
      scheduledPrincipal,
      extraPrincipal,
      totalPayment,
      endingBalance,
      annualRate,
    });

    balance = endingBalance;
  }

  const totalInterest = rows.reduce((s, r) => s + r.interest, 0);
  const totalPrincipal = rows.reduce(
    (s, r) => s + r.scheduledPrincipal + r.extraPrincipal,
    0,
  );
  const totalPayments = rows.reduce((s, r) => s + r.totalPayment, 0);

  return {
    rows,
    totalInterest,
    totalPrincipal,
    totalPayments,
    monthsToPayoff: rows.length,
    maxBalance: input.principal,
    firstMonthPayment,
    repayPhaseFirstPayment: null,
  };
}

export function fmtMoney(n: number, digits = 0): string {
  if (!isFinite(n)) return "—";
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtPct(n: number, digits = 3): string {
  return `${(n * 100).toFixed(digits)}%`;
}
