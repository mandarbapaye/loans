"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AmortResult } from "@/lib/types";

interface SeriesPoint {
  month: number;
  year: number;
  balance: number;
  interest: number;
  principal: number;
  payment: number;
  cumInterest: number;
  cumPrincipal: number;
  phase: "draw" | "repay";
}

function toSeries(result: AmortResult): SeriesPoint[] {
  let cumI = 0;
  let cumP = 0;
  return result.rows.map((r) => {
    cumI += r.interest;
    cumP += r.scheduledPrincipal + r.extraPrincipal;
    return {
      month: r.month,
      year: Number((r.month / 12).toFixed(2)),
      balance: Math.round(r.endingBalance),
      interest: Math.round(r.interest),
      principal: Math.round(r.scheduledPrincipal + r.extraPrincipal),
      payment: Math.round(r.totalPayment),
      cumInterest: Math.round(cumI),
      cumPrincipal: Math.round(cumP),
      phase: r.phase,
    };
  });
}

const moneyTick = (v: number) => {
  if (Math.abs(v) >= 1000) return `$${Math.round(v / 1000)}k`;
  return `$${v}`;
};

const moneyTooltip = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v ?? 0);
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
};

interface ChartsProps {
  result: AmortResult;
  label: string;
  color?: string;
}

export function BalanceChart({ result, label, color = "#2563eb" }: ChartsProps) {
  const data = toSeries(result);
  return (
    <div className="w-full h-64">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 11 }}
            label={{ value: "Year", position: "insideBottom", offset: -5, fontSize: 11 }}
          />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={moneyTick} />
          <Tooltip
            formatter={moneyTooltip}
            labelFormatter={(l) => `Year ${l}`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Area
            type="monotone"
            dataKey="balance"
            name={`${label} balance`}
            stroke={color}
            fill={color}
            fillOpacity={0.2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function InterestPrincipalChart({ result, label }: ChartsProps) {
  // Aggregate by year for cleaner bars
  const byYear = new Map<
    number,
    { year: number; interest: number; principal: number }
  >();
  for (const r of result.rows) {
    const y = r.year;
    if (!byYear.has(y)) byYear.set(y, { year: y, interest: 0, principal: 0 });
    const row = byYear.get(y)!;
    row.interest += r.interest;
    row.principal += r.scheduledPrincipal + r.extraPrincipal;
  }
  const data = Array.from(byYear.values()).map((d) => ({
    year: d.year,
    interest: Math.round(d.interest),
    principal: Math.round(d.principal),
  }));
  return (
    <div className="w-full h-64">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="year" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={moneyTick} />
          <Tooltip
            formatter={moneyTooltip}
            labelFormatter={(l) => `Year ${l}`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar
            dataKey="interest"
            stackId="a"
            name={`${label} interest`}
            fill="#f97316"
          />
          <Bar
            dataKey="principal"
            stackId="a"
            name={`${label} principal`}
            fill="#22c55e"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyPaymentChart({ result, label, color = "#2563eb" }: ChartsProps) {
  const data = toSeries(result);
  return (
    <div className="w-full h-64">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 11 }}
            label={{ value: "Year", position: "insideBottom", offset: -5, fontSize: 11 }}
          />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={moneyTick} />
          <Tooltip
            formatter={moneyTooltip}
            labelFormatter={(l) => `Year ${l}`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line
            type="stepAfter"
            dataKey="payment"
            name={`${label} monthly payment`}
            stroke={color}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface ComparisonProps {
  helocResult: AmortResult;
  heloanResult: AmortResult;
}

export function ComparisonBalanceChart({ helocResult, heloanResult }: ComparisonProps) {
  const helocSeries = toSeries(helocResult);
  const heloanSeries = toSeries(heloanResult);
  const maxLen = Math.max(helocSeries.length, heloanSeries.length);
  const data: Array<{ year: number; HELOC: number | null; HELOAN: number | null }> = [];
  for (let i = 0; i < maxLen; i++) {
    const m = i + 1;
    data.push({
      year: Number((m / 12).toFixed(2)),
      HELOC: helocSeries[i]?.balance ?? 0,
      HELOAN: heloanSeries[i]?.balance ?? 0,
    });
  }
  return (
    <div className="w-full h-72">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="year" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={moneyTick} />
          <Tooltip
            formatter={moneyTooltip}
            labelFormatter={(l) => `Year ${l}`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line dataKey="HELOC" stroke="#2563eb" dot={false} strokeWidth={2} />
          <Line dataKey="HELOAN" stroke="#dc2626" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonPaymentChart({ helocResult, heloanResult }: ComparisonProps) {
  const helocSeries = toSeries(helocResult);
  const heloanSeries = toSeries(heloanResult);
  const maxLen = Math.max(helocSeries.length, heloanSeries.length);
  const data: Array<{ year: number; HELOC: number | null; HELOAN: number | null }> = [];
  for (let i = 0; i < maxLen; i++) {
    const m = i + 1;
    data.push({
      year: Number((m / 12).toFixed(2)),
      HELOC: helocSeries[i]?.payment ?? 0,
      HELOAN: heloanSeries[i]?.payment ?? 0,
    });
  }
  return (
    <div className="w-full h-72">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="year" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} tickFormatter={moneyTick} />
          <Tooltip
            formatter={moneyTooltip}
            labelFormatter={(l) => `Year ${l}`}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line
            dataKey="HELOC"
            stroke="#2563eb"
            dot={false}
            strokeWidth={2}
            type="stepAfter"
          />
          <Line
            dataKey="HELOAN"
            stroke="#dc2626"
            dot={false}
            strokeWidth={2}
            type="stepAfter"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
