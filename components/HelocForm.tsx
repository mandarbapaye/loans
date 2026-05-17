"use client";

import type { HelocInputs, DrawEvent, RateChange } from "@/lib/types";
import { NumberField } from "./NumberField";
import { fmtMoney } from "@/lib/amort";

interface Props {
  value: HelocInputs;
  onChange: (v: HelocInputs) => void;
  suggestedRate?: number;
}

export function HelocForm({ value, onChange, suggestedRate }: Props) {
  const update = <K extends keyof HelocInputs>(k: K, v: HelocInputs[K]) =>
    onChange({ ...value, [k]: v });

  const addDraw = () => {
    update("drawEvents", [
      ...value.drawEvents,
      { month: 12, amount: 50000 },
    ]);
  };
  const updateDraw = (i: number, patch: Partial<DrawEvent>) => {
    const next = [...value.drawEvents];
    next[i] = { ...next[i], ...patch };
    update("drawEvents", next);
  };
  const removeDraw = (i: number) => {
    update("drawEvents", value.drawEvents.filter((_, idx) => idx !== i));
  };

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
    update("rateChanges", value.rateChanges.filter((_, idx) => idx !== i));
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="card-title">Line of credit</h3>
        <div className="grid grid-cols-2 gap-4">
          <NumberField
            label="Credit limit"
            value={value.creditLimit}
            onChange={(n) => update("creditLimit", n)}
            step={10000}
            prefix="$"
          />
          <NumberField
            label="Initial draw (month 1)"
            value={value.initialDraw}
            onChange={(n) => update("initialDraw", n)}
            step={10000}
            prefix="$"
          />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="card-title">Rate</h3>
        <div className="grid grid-cols-2 gap-4">
          <NumberField
            label="Starting APR"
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
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="label">Rate-change scenarios (variable rate what-ifs)</span>
            <button className="btn btn-ghost text-xs" onClick={addRateChange}>
              + Add rate change
            </button>
          </div>
          {value.rateChanges.length === 0 && (
            <p className="text-xs text-slate-500">
              No rate changes modeled — starting APR holds for the full loan.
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
        <h3 className="card-title">Structure</h3>
        <div className="grid grid-cols-2 gap-4">
          <NumberField
            label="Draw period (years)"
            value={value.drawYears}
            onChange={(n) => update("drawYears", Math.max(1, Math.floor(n)))}
            step={1}
          />
          <NumberField
            label="Repayment period (years)"
            value={value.repayYears}
            onChange={(n) => update("repayYears", Math.max(1, Math.floor(n)))}
            step={1}
          />
        </div>
        <NumberField
          label="Extra principal during draw (per month)"
          value={value.drawExtraPrincipal}
          onChange={(n) => update("drawExtraPrincipal", Math.max(0, n))}
          step={100}
          prefix="$"
          help="Beyond interest-only — reduces principal before repayment phase starts."
        />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="card-title m-0">Scheduled additional draws</h3>
          <button className="btn btn-ghost text-xs" onClick={addDraw}>
            + Add draw event
          </button>
        </div>
        {value.drawEvents.length === 0 && (
          <p className="text-xs text-slate-500">
            No additional draws scheduled (only the initial draw). Add events to
            model phased renovation borrowing.
          </p>
        )}
        {value.drawEvents.map((d, i) => (
          <div
            key={i}
            className="grid grid-cols-12 gap-2 items-end p-2 bg-slate-50 rounded-lg"
          >
            <div className="col-span-5">
              <NumberField
                label={`Month # (within ${value.drawYears * 12}-mo draw)`}
                value={d.month}
                onChange={(n) =>
                  updateDraw(i, { month: Math.max(1, Math.floor(n)) })
                }
                step={1}
                min={1}
                max={value.drawYears * 12}
              />
            </div>
            <div className="col-span-5">
              <NumberField
                label="Amount"
                value={d.amount}
                onChange={(n) => updateDraw(i, { amount: Math.max(0, n) })}
                step={5000}
                prefix="$"
              />
            </div>
            <button
              className="col-span-2 btn btn-ghost text-xs"
              onClick={() => removeDraw(i)}
            >
              Remove
            </button>
          </div>
        ))}
        <p className="text-xs text-slate-500">
          Total scheduled draws:{" "}
          {fmtMoney(
            value.initialDraw +
              value.drawEvents.reduce((s, d) => s + d.amount, 0),
          )}{" "}
          (capped at credit limit)
        </p>
      </section>
    </div>
  );
}
