export type Rating = 'A' | 'B' | 'C' | 'C-' | 'D';

export const RATINGS: readonly Rating[] = ['A', 'B', 'C', 'C-', 'D'] as const;

export type PerRating<T> = Record<Rating, T>;

export interface MacroIndicators {
  consumerSpending: number;
  gdpGrowth: number;
  inflationPce: number;
  ismPmi: number;
  bondDefaultRate: number;
  us10y: number;
}

/**
 * Input assumptions for the ECL model. Everything downstream (per-rating rows,
 * portfolio KPIs, the risk-adjusted revenue waterfall) derives from these.
 *
 * "Prior" refers to the closed period with actuals (2020 in the source
 * workbook); "current" is the open forecast period (2021).
 */
export interface Assumptions {
  /** Total current loan book, e.g. 1_500_000_000 */
  totalLoanBook: number;
  /** Number of loans outstanding, used for average loan size */
  totalLoanCount: number;
  /** Number of customers, used for expected default count */
  customerCount: number;
  /** Share of loan book per rating; must sum to 1 */
  portfolioMix: PerRating<number>;
  /** Annualized interest/fee rate per rating */
  interestRate: PerRating<number>;
  /** Probability of default assumed in the prior period */
  priorPd: PerRating<number>;
  /**
   * Multiplier applied to prior PD to get the current-period PD
   * (the workbook adjusts PDs +5% based on prior-period charge-off actuals).
   */
  pdAdjustmentFactor: number;
  /** Loss given default assumed in the prior period */
  priorLgd: PerRating<number>;
  /**
   * Actual prior-period charge-offs as a multiple of prior expected loss.
   * Drives realized recovery rates, which become the current-period LGDs.
   */
  chargeOffFactor: PerRating<number>;
  /** Prior exposure as a fraction of current exposure (0.9 in the workbook) */
  priorExposureFactor: number;
  /** Prior actual (period-end) revenue as a multiple of its forecast (1.05) */
  priorRevenueActualFactor: number;
  origination: {
    /** Total number of new loans to originate */
    totalCount: number;
    /** Target share of originations per rating; must sum to 1 */
    mix: PerRating<number>;
  };
  macro: MacroIndicators;
}

/** Prior (closed) period results per rating — forecast plus actuals. */
export interface PriorRatingRow {
  rating: Rating;
  exposure: number;
  interestRate: number;
  revenueForecast: number;
  /** Actual revenue booked by period end */
  revenuePeriodEnd: number;
  pd: number;
  lgd: number;
  expectedLoss: number;
  /** Gross defaulted balance: exposure x PD */
  defaults: number;
  /** Actual charge-offs (loss) */
  loss: number;
  recovered: number;
  recoveryRate: number;
  /** Actual loss / current-period revenue forecast for this rating */
  lossToRevenue: number;
  /** Revenue expected to be lost from defaulted customers going forward */
  lostFutureRevenue: number;
}

/** Current (forecast) period results per rating. */
export interface CurrentRatingRow {
  rating: Rating;
  exposure: number;
  interestRate: number;
  revenueForecast: number;
  pd: number;
  lgd: number;
  expectedLoss: number;
  /** Exposure surviving default plus new originations */
  futureExposure: number;
}

export interface OriginationRow {
  rating: Rating;
  count: number;
  amount: number;
  revenueForecast: number;
  potentialLoss: number;
}

export interface Trend {
  current: number;
  prior: number;
  /** Relative change: current / prior - 1 */
  change: number;
}

export interface PortfolioResult {
  current: CurrentRatingRow[];
  prior: PriorRatingRow[];
  originations: OriginationRow[];
  averageLoanSize: number;
  kpis: {
    usedExposure: Trend;
    expectedLoss: Trend;
    /** Expected loss as a share of exposure */
    expectedLossRate: number;
    weightedPd: Trend;
    weightedLgd: Trend;
    revenueForecast: Trend;
    /** (period-end revenue - losses) / exposure */
    lossAdjustedYield: Trend;
  };
  priorActuals: {
    defaults: number;
    recovered: number;
    chargeOffs: number;
    recoveryRate: number;
    /** Charge-offs / current revenue forecast */
    lossToRevenue: number;
    lostFutureRevenue: number;
  };
  originationTotals: {
    count: number;
    amount: number;
    revenueForecast: number;
    potentialLoss: number;
  };
  /** Expected number of customer defaults: customers x weighted PD */
  expectedDefaultCount: number;
  waterfall: {
    revenueForecast: number;
    expectedLoss: number;
    lostFutureRevenue: number;
    originationRevenue: number;
    expectedNewLoss: number;
    riskAdjustedRevenue: number;
  };
  /** Origination revenue net of new losses and D-rated expected loss */
  incrementalRevenue: number;
}
