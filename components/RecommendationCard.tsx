"use client";

import type { Recommendation } from "@/lib/recommend";

interface Props {
  rec: Recommendation;
}

export function RecommendationCard({ rec }: Props) {
  const headline =
    rec.pick === "either"
      ? "Toss-up — either option is reasonable"
      : `Lean ${rec.pick}`;
  const headlineClass =
    rec.pick === "HELOC"
      ? "from-blue-500 to-blue-700"
      : rec.pick === "HELOAN"
        ? "from-red-500 to-red-700"
        : "from-slate-500 to-slate-700";

  return (
    <div className="card">
      <h3 className="card-title">Recommendation</h3>
      <div
        className={`bg-gradient-to-r ${headlineClass} text-white rounded-lg p-4 mb-4`}
      >
        <div className="text-xs uppercase tracking-wider opacity-80">
          Based on your inputs
        </div>
        <div className="text-2xl font-bold">{headline}</div>
        <div className="mt-2 flex gap-4 text-sm">
          <div>
            <span className="opacity-70">HELOC score</span>{" "}
            <span className="font-semibold">{rec.score.heloc.toFixed(1)}</span>
          </div>
          <div>
            <span className="opacity-70">HELOAN score</span>{" "}
            <span className="font-semibold">{rec.score.heloan.toFixed(1)}</span>
          </div>
        </div>
      </div>

      <ul className="space-y-2 text-sm">
        {rec.bullets.map((b, i) => (
          <li
            key={i}
            className="leading-relaxed"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(b) }}
          />
        ))}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <Cell
          title="Total cost"
          winner={rec.breakdown.totalCost.winner}
          note={
            rec.breakdown.totalCost.winner === "tie"
              ? "Essentially the same"
              : `${rec.breakdown.totalCost.winner} saves $${rec.breakdown.totalCost.diff.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
          }
        />
        <Cell
          title="Monthly burden"
          winner={rec.breakdown.monthlyBurden.winner}
          note={
            rec.breakdown.monthlyBurden.winner === "tie"
              ? "Comparable peak payments"
              : `${rec.breakdown.monthlyBurden.winner} peak is $${rec.breakdown.monthlyBurden.diff.toLocaleString(undefined, { maximumFractionDigits: 0 })} lower`
          }
        />
        <Cell
          title="Rate risk"
          winner={rec.breakdown.rateRisk.winner}
          note={rec.breakdown.rateRisk.note}
        />
        <Cell
          title="Flexibility"
          winner={rec.breakdown.flexibility.winner}
          note={rec.breakdown.flexibility.note}
        />
      </div>

      <p className="text-xs text-slate-500 mt-4 italic">
        Heuristic guidance only — not financial advice. Verify with a lender
        before borrowing.
      </p>
    </div>
  );
}

function Cell({
  title,
  winner,
  note,
}: {
  title: string;
  winner: "HELOC" | "HELOAN" | "tie";
  note: string;
}) {
  const color =
    winner === "HELOC"
      ? "bg-blue-50 border-blue-200"
      : winner === "HELOAN"
        ? "bg-red-50 border-red-200"
        : "bg-slate-50 border-slate-200";
  return (
    <div className={`border rounded-lg p-3 ${color}`}>
      <div className="text-xs uppercase tracking-wide text-slate-500">
        {title}
      </div>
      <div className="font-semibold text-slate-900 text-sm">
        {winner === "tie" ? "Tie" : winner}
      </div>
      <div className="text-xs text-slate-600 mt-1">{note}</div>
    </div>
  );
}

function renderMarkdown(s: string): string {
  return s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}
