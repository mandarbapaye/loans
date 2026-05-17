"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  BorrowerProfile,
  HelocInputs,
  HeloanInputs,
  RateData,
} from "@/lib/types";
import { simulateHeloc, simulateHeloan, fmtMoney } from "@/lib/amort";
import { recommend } from "@/lib/recommend";
import { HelocForm } from "@/components/HelocForm";
import { HeloanForm } from "@/components/HeloanForm";
import { BorrowerProfileForm } from "@/components/BorrowerProfile";
import {
  BalanceChart,
  ComparisonBalanceChart,
  ComparisonPaymentChart,
  InterestPrincipalChart,
  MonthlyPaymentChart,
} from "@/components/Charts";
import { AmortTable } from "@/components/AmortTable";
import { SummaryStats } from "@/components/SummaryStats";
import { RecommendationCard } from "@/components/RecommendationCard";

type Mode = "HELOC" | "HELOAN" | "COMPARE";

const DEFAULT_HELOC: HelocInputs = {
  creditLimit: 600000,
  initialDraw: 200000,
  drawEvents: [
    { month: 6, amount: 150000 },
    { month: 12, amount: 150000 },
    { month: 18, amount: 100000 },
  ],
  annualRate: 0.0721,
  rateChanges: [],
  drawYears: 10,
  repayYears: 20,
  drawExtraPrincipal: 0,
};

const DEFAULT_HELOAN: HeloanInputs = {
  principal: 600000,
  annualRate: 0.0736,
  rateChanges: [],
  termYears: 15,
  extraPrincipal: 0,
};

const DEFAULT_PROFILE: BorrowerProfile = {
  state: "CA",
  creditScore: 800,
};

export default function Home() {
  const [mode, setMode] = useState<Mode>("COMPARE");
  const [profile, setProfile] = useState<BorrowerProfile>(DEFAULT_PROFILE);
  const [helocInputs, setHelocInputs] = useState<HelocInputs>(DEFAULT_HELOC);
  const [heloanInputs, setHeloanInputs] = useState<HeloanInputs>(DEFAULT_HELOAN);
  const [rates, setRates] = useState<RateData | null>(null);
  const [rateLoading, setRateLoading] = useState(true);
  const [rateError, setRateError] = useState<string | null>(null);

  // Fetch live rates whenever borrower profile changes. Debounce slightly
  // so dragging the credit-score slider doesn't fire dozens of requests.
  const fetchAbort = useRef<AbortController | null>(null);
  useEffect(() => {
    const handle = setTimeout(() => {
      if (fetchAbort.current) fetchAbort.current.abort();
      const ctrl = new AbortController();
      fetchAbort.current = ctrl;
      setRateLoading(true);
      const params = new URLSearchParams({
        state: profile.state,
        creditScore: String(profile.creditScore),
      });
      fetch(`/api/rates?${params}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((data: RateData) => {
          setRates(data);
          setHelocInputs((prev) => ({
            ...prev,
            annualRate: data.suggestedHelocRate ?? prev.annualRate,
          }));
          setHeloanInputs((prev) => ({
            ...prev,
            annualRate: data.suggestedHeloanRate ?? prev.annualRate,
          }));
          setRateError(null);
        })
        .catch((e) => {
          if (e.name !== "AbortError") setRateError(String(e));
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setRateLoading(false);
        });
    }, 250);
    return () => clearTimeout(handle);
  }, [profile.state, profile.creditScore]);

  const helocResult = useMemo(() => simulateHeloc(helocInputs), [helocInputs]);
  const heloanResult = useMemo(() => simulateHeloan(heloanInputs), [heloanInputs]);
  const rec = useMemo(
    () =>
      recommend({
        heloc: { inputs: helocInputs, result: helocResult },
        heloan: { inputs: heloanInputs, result: heloanResult },
      }),
    [helocInputs, helocResult, heloanInputs, heloanResult],
  );

  return (
    <main className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Renovation Loan Modeler
            </h1>
            <p className="text-sm text-slate-500">
              HELOC vs HELOAN side-by-side modeling with live rate data.
            </p>
          </div>
          <RateBanner rates={rates} loading={rateLoading} error={rateError} />
        </div>
        <div className="max-w-7xl mx-auto px-6 flex gap-1">
          <button
            className={`tab ${mode === "HELOC" ? "tab-active" : "tab-inactive"}`}
            onClick={() => setMode("HELOC")}
          >
            HELOC only
          </button>
          <button
            className={`tab ${mode === "HELOAN" ? "tab-active" : "tab-inactive"}`}
            onClick={() => setMode("HELOAN")}
          >
            HELOAN only
          </button>
          <button
            className={`tab ${mode === "COMPARE" ? "tab-active" : "tab-inactive"}`}
            onClick={() => setMode("COMPARE")}
          >
            Compare both
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <BorrowerProfileForm value={profile} onChange={setProfile} />
          </div>
          <div className="card">
            <h2 className="card-title">Looked-up rates</h2>
            <RateBreakdown rates={rates} loading={rateLoading} error={rateError} />
          </div>
        </div>

        {mode === "HELOC" && (
          <SingleView
            kind="HELOC"
            inputs={helocInputs}
            result={helocResult}
            setHeloc={setHelocInputs}
            setHeloan={setHeloanInputs}
            heloanInputs={heloanInputs}
            suggestedHelocRate={rates?.suggestedHelocRate}
            suggestedHeloanRate={rates?.suggestedHeloanRate}
          />
        )}
        {mode === "HELOAN" && (
          <SingleView
            kind="HELOAN"
            inputs={heloanInputs}
            result={heloanResult}
            setHeloc={setHelocInputs}
            setHeloan={setHeloanInputs}
            heloanInputs={heloanInputs}
            helocInputs={helocInputs}
            suggestedHelocRate={rates?.suggestedHelocRate}
            suggestedHeloanRate={rates?.suggestedHeloanRate}
          />
        )}
        {mode === "COMPARE" && (
          <CompareView
            helocInputs={helocInputs}
            heloanInputs={heloanInputs}
            helocResult={helocResult}
            heloanResult={heloanResult}
            setHelocInputs={setHelocInputs}
            setHeloanInputs={setHeloanInputs}
            recommendation={rec}
            suggestedHelocRate={rates?.suggestedHelocRate}
            suggestedHeloanRate={rates?.suggestedHeloanRate}
          />
        )}

        <footer className="text-center text-xs text-slate-400 py-6">
          For modeling and education only. Not financial advice. Verify rates and
          terms with a licensed lender before signing.
        </footer>
      </div>
    </main>
  );
}

function RateBanner({
  rates,
  loading,
  error,
}: {
  rates: RateData | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading && !rates)
    return <div className="text-xs text-slate-500">Looking up rates…</div>;
  if (error || !rates)
    return <div className="text-xs text-red-600">Rate fetch failed; using defaults.</div>;
  return (
    <div className="text-right">
      <div className="text-xs text-slate-500">
        {loading ? "Updating…" : `As of ${rates.asOf}`}
      </div>
      <div className="text-sm font-medium text-slate-900">
        HELOC {(rates.suggestedHelocRate * 100).toFixed(2)}% · HELOAN{" "}
        {(rates.suggestedHeloanRate * 100).toFixed(2)}%
      </div>
      <div className="text-[10px] text-slate-400">{rates.region}</div>
    </div>
  );
}

function RateBreakdown({
  rates,
  loading,
  error,
}: {
  rates: RateData | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading && !rates)
    return <div className="text-sm text-slate-500">Looking up rates…</div>;
  if (error || !rates)
    return <div className="text-sm text-red-600">Rate fetch failed: {error}</div>;
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="text-xs text-blue-700 font-medium">HELOC</div>
          <div className="text-xl font-bold text-blue-900">
            {(rates.suggestedHelocRate * 100).toFixed(2)}%
          </div>
        </div>
        <div className="bg-red-50 rounded-lg p-3">
          <div className="text-xs text-red-700 font-medium">HELOAN</div>
          <div className="text-xl font-bold text-red-900">
            {(rates.suggestedHeloanRate * 100).toFixed(2)}%
          </div>
        </div>
      </div>
      <ul className="space-y-1.5 text-xs text-slate-600">
        {rates.adjustments.map((a, i) => (
          <li key={i} className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>{a.label}</span>
          </li>
        ))}
      </ul>
      <p className="text-[10px] text-slate-400 mt-3">
        As of {rates.asOf} · {rates.source}
      </p>
    </div>
  );
}

function SingleView({
  kind,
  inputs,
  result,
  setHeloc,
  setHeloan,
  heloanInputs,
  helocInputs,
  suggestedHelocRate,
  suggestedHeloanRate,
}: {
  kind: "HELOC" | "HELOAN";
  inputs: any;
  result: any;
  setHeloc: (v: HelocInputs) => void;
  setHeloan: (v: HeloanInputs) => void;
  heloanInputs?: HeloanInputs;
  helocInputs?: HelocInputs;
  suggestedHelocRate?: number;
  suggestedHeloanRate?: number;
}) {
  const color = kind === "HELOC" ? "#2563eb" : "#dc2626";
  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="xl:col-span-4 card">
        <h2 className="card-title">
          {kind === "HELOC" ? "HELOC inputs" : "HELOAN inputs"}
        </h2>
        {kind === "HELOC" ? (
          <HelocForm
            value={inputs}
            onChange={setHeloc}
            suggestedRate={suggestedHelocRate}
          />
        ) : (
          <HeloanForm
            value={inputs}
            onChange={setHeloan}
            suggestedRate={suggestedHeloanRate}
          />
        )}
      </div>
      <div className="xl:col-span-8 space-y-6">
        <div className="card">
          <h2 className="card-title">Summary</h2>
          <SummaryStats result={result} label={kind} />
        </div>
        <div className="card">
          <h2 className="card-title">Balance over time</h2>
          <BalanceChart result={result} label={kind} color={color} />
        </div>
        <div className="card">
          <h2 className="card-title">Interest vs principal (per year)</h2>
          <InterestPrincipalChart result={result} label={kind} />
        </div>
        <div className="card">
          <h2 className="card-title">Monthly payment over time</h2>
          <MonthlyPaymentChart result={result} label={kind} color={color} />
        </div>
        <div className="card">
          <h2 className="card-title">Amortization schedule</h2>
          <AmortTable result={result} />
        </div>
      </div>
    </div>
  );
}

function CompareView({
  helocInputs,
  heloanInputs,
  helocResult,
  heloanResult,
  setHelocInputs,
  setHeloanInputs,
  recommendation,
  suggestedHelocRate,
  suggestedHeloanRate,
}: {
  helocInputs: HelocInputs;
  heloanInputs: HeloanInputs;
  helocResult: any;
  heloanResult: any;
  setHelocInputs: (v: HelocInputs) => void;
  setHeloanInputs: (v: HeloanInputs) => void;
  recommendation: ReturnType<typeof recommend>;
  suggestedHelocRate?: number;
  suggestedHeloanRate?: number;
}) {
  return (
    <div className="space-y-6">
      <RecommendationCard rec={recommendation} />

      <div className="card">
        <h2 className="card-title">Side-by-side summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-600" />
              <h3 className="font-semibold text-slate-900">HELOC</h3>
            </div>
            <SummaryStats result={helocResult} label="HELOC" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-600" />
              <h3 className="font-semibold text-slate-900">HELOAN</h3>
            </div>
            <SummaryStats result={heloanResult} label="HELOAN" />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-4 border-t border-slate-200">
          <Compare metric="Total interest" heloc={helocResult.totalInterest} heloan={heloanResult.totalInterest} />
          <Compare metric="Total paid" heloc={helocResult.totalPayments} heloan={heloanResult.totalPayments} />
          <Compare metric="First payment" heloc={helocResult.firstMonthPayment} heloan={heloanResult.firstMonthPayment} />
          <Compare
            metric="Peak monthly payment"
            heloc={Math.max(helocResult.firstMonthPayment, helocResult.repayPhaseFirstPayment ?? 0)}
            heloan={heloanResult.firstMonthPayment}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="card-title">Balance over time (both)</h2>
          <ComparisonBalanceChart
            helocResult={helocResult}
            heloanResult={heloanResult}
          />
        </div>
        <div className="card">
          <h2 className="card-title">Monthly payment over time (both)</h2>
          <ComparisonPaymentChart
            helocResult={helocResult}
            heloanResult={heloanResult}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-blue-600" />
            <h2 className="card-title m-0">HELOC inputs</h2>
          </div>
          <HelocForm
            value={helocInputs}
            onChange={setHelocInputs}
            suggestedRate={suggestedHelocRate}
          />
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-red-600" />
            <h2 className="card-title m-0">HELOAN inputs</h2>
          </div>
          <HeloanForm
            value={heloanInputs}
            onChange={setHeloanInputs}
            suggestedRate={suggestedHeloanRate}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="card-title">HELOC interest vs principal</h2>
          <InterestPrincipalChart result={helocResult} label="HELOC" />
        </div>
        <div className="card">
          <h2 className="card-title">HELOAN interest vs principal</h2>
          <InterestPrincipalChart result={heloanResult} label="HELOAN" />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="card-title">HELOC amortization</h2>
          <AmortTable result={helocResult} />
        </div>
        <div className="card">
          <h2 className="card-title">HELOAN amortization</h2>
          <AmortTable result={heloanResult} />
        </div>
      </div>
    </div>
  );
}

function Compare({
  metric,
  heloc,
  heloan,
}: {
  metric: string;
  heloc: number;
  heloan: number;
}) {
  const winner = heloc < heloan ? "HELOC" : heloan < heloc ? "HELOAN" : "tie";
  const diff = Math.abs(heloc - heloan);
  return (
    <div className="border border-slate-200 rounded-lg p-3">
      <div className="text-xs text-slate-500">{metric}</div>
      <div className="flex justify-between mt-1">
        <div>
          <div className="text-xs text-slate-500">HELOC</div>
          <div
            className={`text-sm font-semibold ${winner === "HELOC" ? "text-blue-700" : "text-slate-700"}`}
          >
            {fmtMoney(heloc)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">HELOAN</div>
          <div
            className={`text-sm font-semibold ${winner === "HELOAN" ? "text-red-700" : "text-slate-700"}`}
          >
            {fmtMoney(heloan)}
          </div>
        </div>
      </div>
      {winner !== "tie" && (
        <div className="text-xs mt-1 text-slate-500">
          {winner} lower by {fmtMoney(diff)}
        </div>
      )}
    </div>
  );
}
