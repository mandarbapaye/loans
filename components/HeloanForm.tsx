"use client";

import type { HeloanInputs, RateChange } from "@/lib/types";
import { NumberField } from "./NumberField";

interface Props {
  value: HeloanInputs;
  onChange: (v: HeloanInputs) => void;
  suggestedRate?: number;
}

const TERM_OPTIONS = [5, 10, 15, 20, 30];

export function HeloanForm({ value, onChange, suggestedRate }: Props) {
  const update = <K extends keyof HeloanInputs>(k: K, v: HeloanInputs[K]) =>
    onChange({ ...value, [k]: v });

  const addRateChange = () => {
    update("rateChanges", [
      ...value.rateChanges,
      { month: 24, newAnnualRate: value.annualRate + 0.01 },
    ]);
  };
  const updateRateChange = (i: number, patch: Partial<RateChange>) => {
    const next = [...value.rateChanges];
    next[i] = { ...next[i], ...patch };
    update("rateChanges", next);
  };
  const removeRateChange = (i: number) => {
    update(
      "rateChanges",
      value.rateChanges.filter((_, idx) => idx !== i),
    );
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="card-title">Loan</h3>
        <div className="grid grid-cols-2 gap-4">
          <NumberField
            label="Loan amount (lump sum, disbursed day 1)"
            value={value.principal}
            onChange={(n) => update("principal", n)}
            step={10000}
            prefix="$"
          />
          <div className="flex flex-col gap-1">
            <label className="label">Term</label>
            <div className="flex gap-2 flex-wrap">
              {TERM_OPTIONS.map((t) => (
                <button
                  key={t}
                  onClick={() => update("termYears", t)}
                  className={`pill ${
                    value.termYears === t
                      ? "bg-brand-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {t}-yr
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="card-title">Rate</h3>
        <NumberField
          label="Fixed APR"
          value={value.annualRate * 100}
          onChange={(n) => update("annualRate", n / 100)}
          step={0.01}
          suffix="%"
          help={
            suggestedRate
              ? `Suggested for 800+ FICO Bay Area: ${(suggestedRate * 100).toFixed(3)}%`
              : undefined
          }
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="label">Rate-change scenarios (what-if refi)</span>
            <button className="btn btn-ghost text-xs" onClick={addRateChange}>
              + Add rate change
            </button>
          </div>
          {value.rateChanges.length === 0 && (
            <p className="text-xs text-slate-500">
              HELOAN is fixed-rate. Add a row to model a hypothetical refinance
              or rate-mod event.
            </p>
          )}
          {value.rateChanges.map((rc, i) => (
            <div
              key={i}
              className="grid grid-cols-12 gap-2 items-end p-2 bg-slate-50 rounded-lg"
            >
              <div className="col-span-5">
                <NumberField
                  label="Starting month #"
                  value={rc.month}
                  onChange={(n) => updateRateChange(i, { month: n })}
                  step={1}
                  min={1}
                />
              </div>
              <div className="col-span-5">
                <NumberField
                  label="New APR"
                  value={rc.newAnnualRate * 100}
                  onChange={(n) =>
                    updateRateChange(i, { newAnnualRate: n / 100 })
                  }
                  step={0.01}
                  suffix="%"
                />
              </div>
              <button
                className="col-span-2 btn btn-ghost text-xs"
                onClick={() => removeRateChange(i)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="card-title">Prepayment</h3>
        <NumberField
          label="Extra principal (per month)"
          value={value.extraPrincipal}
          onChange={(n) => update("extraPrincipal", Math.max(0, n))}
          step={100}
          prefix="$"
          help="Pay this much extra each month — shortens payoff and reduces total interest."
        />
      </section>
    </div>
  );
}
