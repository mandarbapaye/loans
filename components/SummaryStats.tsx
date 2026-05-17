"use client";

import type { AmortResult } from "@/lib/types";
import { fmtMoney } from "@/lib/amort";

interface Props {
  result: AmortResult;
  label: string;
}

export function SummaryStats({ result, label }: Props) {
  const repayKicksIn =
    result.repayPhaseFirstPayment !== null && result.repayPhaseFirstPayment > 0;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Stat
        label="First-month payment"
        value={fmtMoney(result.firstMonthPayment, 0)}
      />
      {repayKicksIn ? (
        <Stat
          label="First repay-phase payment"
          value={fmtMoney(result.repayPhaseFirstPayment!, 0)}
          accent="amber"
        />
      ) : (
        <Stat
          label="Months to payoff"
          value={String(result.monthsToPayoff)}
        />
      )}
      <Stat
        label="Total interest"
        value={fmtMoney(result.totalInterest, 0)}
        accent="orange"
      />
      <Stat
        label="Total paid"
        value={fmtMoney(result.totalPayments, 0)}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "amber" | "orange";
}) {
  const accentClass =
    accent === "orange"
      ? "text-orange-700"
      : accent === "amber"
        ? "text-amber-700"
        : "text-slate-900";
  return (
    <div className="bg-slate-50 rounded-lg px-3 py-3">
      <div className="text-xs text-slate-500 font-medium">{label}</div>
      <div className={`text-lg font-bold mt-0.5 ${accentClass}`}>{value}</div>
    </div>
  );
}
