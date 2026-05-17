"use client";

import type { BorrowerProfile } from "@/lib/types";

interface Props {
  value: BorrowerProfile;
  onChange: (v: BorrowerProfile) => void;
}

const US_STATES: Array<[string, string]> = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
];

function creditTierLabel(score: number): { label: string; color: string } {
  if (score >= 800) return { label: "Exceptional", color: "bg-emerald-100 text-emerald-700" };
  if (score >= 760) return { label: "Very good", color: "bg-emerald-100 text-emerald-700" };
  if (score >= 720) return { label: "Good", color: "bg-blue-100 text-blue-700" };
  if (score >= 680) return { label: "Fair", color: "bg-amber-100 text-amber-700" };
  if (score >= 640) return { label: "Below average", color: "bg-orange-100 text-orange-700" };
  return { label: "Poor", color: "bg-red-100 text-red-700" };
}

export function BorrowerProfileForm({ value, onChange }: Props) {
  const tier = creditTierLabel(value.creditScore);
  return (
    <div className="card">
      <h2 className="card-title">Borrower profile</h2>
      <p className="text-xs text-slate-500 mb-4">
        Rates and adjustments are looked up based on your state and credit
        score. Change these and the suggested rates update automatically.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label className="label">State</label>
          <select
            className="input"
            value={value.state}
            onChange={(e) => onChange({ ...value, state: e.target.value })}
          >
            {US_STATES.map(([code, name]) => (
              <option key={code} value={code}>
                {code} — {name}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">
            High-competition markets (CA, NY, MA, WA, etc.) get a small pricing
            discount.
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <label className="label">Credit score (FICO)</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              className="input"
              value={value.creditScore}
              min={300}
              max={850}
              step={10}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                onChange({
                  ...value,
                  creditScore: Number.isFinite(n)
                    ? Math.max(300, Math.min(850, n))
                    : value.creditScore,
                });
              }}
            />
            <span className={`pill ${tier.color}`}>{tier.label}</span>
          </div>
          <input
            type="range"
            min={500}
            max={850}
            step={5}
            value={value.creditScore}
            onChange={(e) =>
              onChange({ ...value, creditScore: parseInt(e.target.value, 10) })
            }
            className="w-full mt-1"
          />
          <p className="text-xs text-slate-500">
            Tiers: 800+ exceptional · 760+ very good · 720+ good · 680+ fair ·
            640+ below average · &lt;640 poor.
          </p>
        </div>
      </div>
    </div>
  );
}
