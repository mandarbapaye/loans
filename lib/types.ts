export type LoanKind = "HELOC" | "HELOAN";

export interface DrawEvent {
  month: number; // 1-indexed month within draw period
  amount: number; // positive = additional draw
}

export interface RateChange {
  month: number; // month from start
  newAnnualRate: number; // e.g., 0.0725
}

export interface HelocInputs {
  creditLimit: number; // max line
  initialDraw: number; // drawn at month 1
  drawEvents: DrawEvent[]; // additional draws during draw period
  annualRate: number; // starting APR (e.g., 0.0725)
  rateChanges: RateChange[]; // optional rate-change scenario
  drawYears: number; // length of interest-only draw period
  repayYears: number; // length of P&I repayment period
  drawExtraPrincipal: number; // extra $/month toward principal during draw
}

export interface HeloanInputs {
  principal: number;
  annualRate: number;
  rateChanges: RateChange[]; // (rare for fixed loans but allowed as "what-if refi" sim)
  termYears: number; // 5/10/15/20/30
  extraPrincipal: number; // extra $/month toward principal
}

export type Phase = "draw" | "repay";

export interface AmortRow {
  month: number; // 1..N
  year: number;
  phase: Phase;
  startingBalance: number;
  draw: number; // additional draw this month (HELOC only)
  interest: number;
  scheduledPrincipal: number; // principal portion of scheduled payment
  extraPrincipal: number;
  totalPayment: number;
  endingBalance: number;
  annualRate: number;
}

export interface AmortResult {
  rows: AmortRow[];
  totalInterest: number;
  totalPrincipal: number;
  totalPayments: number;
  monthsToPayoff: number;
  maxBalance: number;
  firstMonthPayment: number;
  repayPhaseFirstPayment: number | null; // HELOC: first P&I payment when repay starts
}

export interface RateAdjustment {
  label: string;
  helocDelta: number; // decimal, applied additively (e.g. -0.003 = -0.30pp)
  heloanDelta: number;
}

export interface RateData {
  helocRate: number; // decimal, national avg baseline
  heloanRate: number;
  suggestedHelocRate: number; // after all adjustments
  suggestedHeloanRate: number;
  asOf: string;
  source: string;
  region: string;
  adjustments: RateAdjustment[]; // transparent breakdown
  notes?: string;
}

export interface BorrowerProfile {
  state: string; // two-letter US state code, e.g. "CA"
  creditScore: number; // FICO
}
