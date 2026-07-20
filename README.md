# ECL Dashboard

Web version of the Expected Credit Loss dashboard originally built in Excel
("VaR Dashboard v05.xlsx"). Estimates potential losses and exposure for a
lending portfolio segmented into five risk ratings (A, B, C, C-, D), using
simulated inputs.

## Model

- Expected Loss = Exposure × Probability of Default × Loss Given Default, per rating
- Current-period PDs are stepped from prior-period PDs based on charge-off actuals; current LGDs are `1 − realized recovery rate`
- Prior-period actuals: defaults, recoveries, charge-offs, lost future revenue
- Originations projected from a target rating mix
- Risk-adjusted revenue waterfall: revenue − expected loss − lost future revenue + origination revenue − expected new loss

## App

Two views, toggled in the header:

- **Dashboard** — KPI tiles with trends, risk-adjusted revenue waterfall,
  current/future portfolio mix donuts, recoveries and originations charts,
  rating concentration, top-10 exposures, macro panel.
- **Assumptions & tools** — editable model inputs (per-rating PD/LGD/mix/rates,
  originations, model settings, macro) with a live impact bar, plus the
  credit-limit calculator from the workbook's "CL Calcualtions" sheet.

Header controls switch between the workbook baseline and seeded simulated
portfolios (same seed → same book). Note: the baseline mix deliberately sums
to 101%, matching the workbook (used exposure $1.515B on a $1.5B book).

Additional analytics on top of the workbook:

- **Loss distribution (Monte Carlo)** — one-factor Vasicek simulation of
  portfolio credit losses with expected loss, unexpected loss (σ), VaR 95/99,
  and economic capital; asset correlation and trial count are adjustable.
- **Scenarios** — Base / Recession / Expansion presets stress PDs, recovery
  outcomes, originations, and the macro readings on top of the current
  assumptions (`?scenario=recession` deep-links).
- **Export CSV** — full model outputs (KPIs, per-rating tables, waterfall,
  Monte Carlo stats, macro) as a multi-section CSV.

## Structure

- `src/engine/types.ts` — model input/output types
- `src/engine/baseline.ts` — baseline assumptions transcribed from the workbook
- `src/engine/calc.ts` — pure calculation engine
- `src/engine/simulate.ts` — seeded simulated-input generator
- `src/engine/partners.ts` — simulated top-10 exposure relationships
- `src/engine/creditLimit.ts` — credit-limit formulas and loan-fee matrix
- `src/engine/montecarlo.ts` — Vasicek loss simulation (VaR, economic capital)
- `src/engine/scenarios.ts` — recession/expansion stress transforms
- `src/engine/*.test.ts` — tests asserting the engine reproduces the workbook's outputs exactly
- `src/components/` — dashboard charts (Recharts), assumptions editor, calculator
- `src/ui/` — chart theme (validated light/dark palettes) and number formatting

## Commands

```sh
npm run dev    # start dev server
npm test       # run engine tests
npm run build  # typecheck + production build
```
