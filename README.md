# HELOC vs HELOAN — Renovation Loan Modeler

A Next.js app that helps you model, compare, and decide between a HELOC and a
home equity loan (HELOAN) for a home renovation. Built for an 800+ FICO
borrower in the SF Bay Area but parameters are fully editable.

## Features

- **Live rate fetch** — server-side scrape of Bankrate's HELOC/HELOAN page on
  page load, with a documented embedded fallback. Applies a small adjustment
  for 800+ FICO and Bay Area pricing.
- **HELOC modeling** — interest-only draw period (default 10 yr) followed by
  P&I repayment (default 20 yr). Configure credit limit, initial draw,
  scheduled additional draw events (phased renovation), extra monthly
  principal during draw, and rate-change scenarios.
- **HELOAN modeling** — fixed-rate term picker (5/10/15/20/30), lump-sum
  disbursement on day 1, optional extra principal per month, and what-if
  rate-change events (refi scenarios).
- **Charts** — balance over time, interest-vs-principal stacked bars by year,
  monthly-payment line chart. Side-by-side comparison versions for both loan
  types.
- **Amortization table** — monthly or yearly view, color-coded by phase.
- **Recommendation engine** — weighted score across total cost, monthly
  burden, rate risk, and flexibility. Produces a "Lean HELOC / Lean HELOAN /
  Toss-up" verdict with narrative reasoning.

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Deploy to Vercel

1. Push this directory to a GitHub repo.
2. Import the repo at <https://vercel.com/new>.
3. Vercel auto-detects Next.js — no environment variables needed.
4. Click Deploy.

Or with the Vercel CLI:

```bash
npm i -g vercel
vercel             # link & deploy preview
vercel --prod      # production deploy
```

## Inputs at a glance

| Field | Default | Notes |
|---|---|---|
| HELOC credit limit | $600,000 | Max line; draws capped at this |
| HELOC initial draw | $200,000 | Drawn at month 1 |
| HELOC draw events | 3 phased ($150k m6, $150k m12, $100k m18) | Editable list |
| HELOC starting APR | ~live - 0.30 pp | Adjusted for 800+ FICO |
| HELOC draw / repay | 10 yr / 20 yr | Industry standard |
| HELOAN principal | $600,000 | Lump sum day 1 |
| HELOAN term | 15 yr default; 5/10/15/20/30 options | |
| HELOAN starting APR | ~live - 0.30 pp | Adjusted for 800+ FICO |

## Notes on accuracy

- The live rate scrape can break if Bankrate changes its markup. In that case
  the app falls back to embedded national-average baselines (HELOC 7.21%,
  HELOAN 7.36% as of May 2026 per Bankrate / Yahoo Finance).
- Bay Area 800+ FICO typically prices ~0.25–0.75 pp below national average;
  the app applies a conservative −0.30 pp suggested-rate adjustment. You can
  always override the rate manually.
- HELOC repayment is computed as fully-amortizing P&I over the configured
  repayment years; this is the most common structure but some lenders offer
  balloon or alternative structures.
- Rate-change scenarios assume the new rate persists until another change. The
  scheduled payment is recomputed on each rate change to fully amortize the
  remaining balance over the remaining repayment months.

## Not financial advice

This tool is for modeling and education. Verify rates and terms with a
licensed lender before signing anything.
