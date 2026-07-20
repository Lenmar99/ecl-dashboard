import type { Assumptions } from './types';

/**
 * Baseline assumptions transcribed from "VaR Dashboard v05.xlsx".
 * Unit tests assert that running the engine on these inputs reproduces the
 * workbook's dashboard outputs exactly.
 */
export const BASELINE_ASSUMPTIONS: Assumptions = {
  totalLoanBook: 1_500_000_000,
  totalLoanCount: 210_000,
  customerCount: 200_000,
  // Data!C58:C62 — "Normal Distribution" of the book across ratings
  portfolioMix: { A: 0.1, B: 0.27, C: 0.27, 'C-': 0.27, D: 0.1 },
  // Data!D58:D62 — C is the 20% anchor, others scaled ±22%/±44%
  interestRate: { A: 0.112, B: 0.156, C: 0.2, 'C-': 0.244, D: 0.288 },
  // Data!H7:H11 — prior-period PDs
  priorPd: { A: 0.02, B: 0.04, C: 0.06, 'C-': 0.08, D: 0.2 },
  // Data!H2 "=H7*1.05" — PDs stepped up 5% after prior-period actuals
  pdAdjustmentFactor: 1.05,
  // Data!I7:I11 — prior-period LGDs
  priorLgd: { A: 0.1, B: 0.15, C: 0.3, 'C-': 0.5, D: 0.7 },
  // Data!K7:K11 — actual charge-offs as a multiple of prior expected loss
  chargeOffFactor: { A: 0.75, B: 1.05, C: 0.7, 'C-': 1.0, D: 0.9 },
  // Data!C7 "=C2*0.9"
  priorExposureFactor: 0.9,
  // Data!J7 "=E7*1.05"
  priorRevenueActualFactor: 1.05,
  origination: {
    // Origination KPIs!E9 and G4:G8 target mix (no new D-rated business)
    totalCount: 52_500,
    mix: { A: 0.2, B: 0.5, C: 0.2, 'C-': 0.1, D: 0 },
  },
  // Dashboard macro panel (June/Q2 2022 readings)
  macro: {
    consumerSpending: 0.0108,
    gdpGrowth: -0.009,
    inflationPce: 0.068,
    ismPmi: 53,
    bondDefaultRate: 0.025,
    us10y: 0.0279,
  },
};
