"use client";

import { useState } from "react";
import type { AmortResult } from "@/lib/types";
import { fmtMoney, fmtPct } from "@/lib/amort";

interface Props {
  result: AmortResult;
}

type View = "monthly" | "yearly";

export function AmortTable({ result }: Props) {
  const [view, setView] = useState<View>("monthly");
  const [showAll, setShowAll] = useState(false);

  if (result.rows.length === 0) {
    return <p className="text-sm text-slate-500">No rows to display.</p>;
  }

  const monthlyRows = result.rows;
  const yearlyRows = (() => {
    const byYear = new Map<
      number,
      {
        year: number;
        phase: string;
        startingBalance: number;
        endingBalance: number;
        draw: number;
        interest: number;
        principal: number;
        extra: number;
        totalPayment: number;
        rate: number;
      }
    >();
    for (const r of result.rows) {
      const y = r.year;
      const existing = byYear.get(y);
      if (!existing) {
        byYear.set(y, {
          year: y,
          phase: r.phase,
          startingBalance: r.startingBalance,
          endingBalance: r.endingBalance,
          draw: r.draw,
          interest: r.interest,
          principal: r.scheduledPrincipal,
          extra: r.extraPrincipal,
          totalPayment: r.totalPayment,
          rate: r.annualRate,
        });
      } else {
        existing.endingBalance = r.endingBalance;
        existing.draw += r.draw;
        existing.interest += r.interest;
        existing.principal += r.scheduledPrincipal;
        existing.extra += r.extraPrincipal;
        existing.totalPayment += r.totalPayment;
        existing.rate = r.annualRate;
        if (r.phase === "repay") existing.phase = "repay";
      }
    }
    return Array.from(byYear.values());
  })();

  const maxShown = showAll
    ? view === "monthly"
      ? monthlyRows.length
      : yearlyRows.length
    : view === "monthly"
      ? 24
      : 30;

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <button
          className={`pill ${view === "monthly" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}
          onClick={() => setView("monthly")}
        >
          Monthly
        </button>
        <button
          className={`pill ${view === "yearly" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}
          onClick={() => setView("yearly")}
        >
          Yearly summary
        </button>
        <div className="flex-1" />
        <button
          className="text-xs text-brand-700 hover:underline"
          onClick={() => setShowAll((s) => !s)}
        >
          {showAll ? "Show first rows only" : "Show all rows"}
        </button>
      </div>

      <div className="overflow-auto max-h-[480px] border border-slate-200 rounded-lg">
        <table className="amort">
          {view === "monthly" ? (
            <>
              <thead className="sticky top-0">
                <tr>
                  <th>Month</th>
                  <th>Phase</th>
                  <th>Rate</th>
                  <th>Start bal.</th>
                  <th>Draw</th>
                  <th>Interest</th>
                  <th>Principal</th>
                  <th>Extra</th>
                  <th>Payment</th>
                  <th>End bal.</th>
                </tr>
              </thead>
              <tbody>
                {monthlyRows.slice(0, maxShown).map((r) => (
                  <tr
                    key={r.month}
                    className={r.phase === "draw" ? "phase-draw" : "phase-repay"}
                  >
                    <td>{r.month}</td>
                    <td>
                      <span
                        className={`pill ${r.phase === "draw" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                      >
                        {r.phase}
                      </span>
                    </td>
                    <td>{fmtPct(r.annualRate, 3)}</td>
                    <td>{fmtMoney(r.startingBalance)}</td>
                    <td>{r.draw ? fmtMoney(r.draw) : "—"}</td>
                    <td>{fmtMoney(r.interest, 2)}</td>
                    <td>{fmtMoney(r.scheduledPrincipal, 2)}</td>
                    <td>{r.extraPrincipal ? fmtMoney(r.extraPrincipal, 2) : "—"}</td>
                    <td className="font-medium">{fmtMoney(r.totalPayment, 2)}</td>
                    <td>{fmtMoney(r.endingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </>
          ) : (
            <>
              <thead className="sticky top-0">
                <tr>
                  <th>Year</th>
                  <th>End phase</th>
                  <th>End rate</th>
                  <th>Draws</th>
                  <th>Interest</th>
                  <th>Principal</th>
                  <th>Extra</th>
                  <th>Total paid</th>
                  <th>End balance</th>
                </tr>
              </thead>
              <tbody>
                {yearlyRows.slice(0, maxShown).map((r) => (
                  <tr
                    key={r.year}
                    className={r.phase === "draw" ? "phase-draw" : "phase-repay"}
                  >
                    <td>{r.year}</td>
                    <td>
                      <span
                        className={`pill ${r.phase === "draw" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                      >
                        {r.phase}
                      </span>
                    </td>
                    <td>{fmtPct(r.rate, 3)}</td>
                    <td>{r.draw ? fmtMoney(r.draw) : "—"}</td>
                    <td>{fmtMoney(r.interest)}</td>
                    <td>{fmtMoney(r.principal)}</td>
                    <td>{r.extra ? fmtMoney(r.extra) : "—"}</td>
                    <td className="font-medium">{fmtMoney(r.totalPayment)}</td>
                    <td>{fmtMoney(r.endingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </>
          )}
        </table>
      </div>
      {!showAll && (
        <p className="text-xs text-slate-500 mt-2">
          Showing first {maxShown} {view === "monthly" ? "months" : "years"} of{" "}
          {view === "monthly" ? monthlyRows.length : yearlyRows.length} total.
        </p>
      )}
    </div>
  );
}
