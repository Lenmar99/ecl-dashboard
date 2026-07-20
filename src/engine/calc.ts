import type {
  Assumptions,
  CurrentRatingRow,
  OriginationRow,
  PortfolioResult,
  PriorRatingRow,
  Rating,
  Trend,
} from './types';
import { RATINGS } from './types';

function trend(current: number, prior: number): Trend {
  return { current, prior, change: current / prior - 1 };
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

function weightedAvg(values: number[], weights: number[]): number {
  return (
    sum(values.map((v, i) => v * weights[i])) / sum(weights)
  );
}

/**
 * Runs the full ECL model:
 *
 * 1. Prior period: expected loss (EAD x PD x LGD) against assumed PDs/LGDs,
 *    then actual charge-offs, realized recovery rates, and lost future
 *    revenue from defaulted customers.
 * 2. Current period: PDs stepped by the adjustment factor, LGDs set to
 *    1 - realized recovery rate, expected loss recomputed.
 * 3. Originations: target mix applied to new-loan count, revenue and
 *    potential loss projected per rating.
 * 4. Portfolio KPIs, prior actuals, and the risk-adjusted revenue waterfall.
 */
export function computePortfolio(a: Assumptions): PortfolioResult {
  const averageLoanSize = a.totalLoanBook / a.totalLoanCount;

  // --- Current-period exposure and pricing (LGD filled in after prior actuals)
  const exposure = {} as Record<Rating, number>;
  for (const r of RATINGS) exposure[r] = a.totalLoanBook * a.portfolioMix[r];

  // --- Prior period: forecast, actuals, recoveries
  const prior: PriorRatingRow[] = RATINGS.map((rating) => {
    const expo = exposure[rating] * a.priorExposureFactor;
    const rate = a.interestRate[rating];
    const revenueForecast = expo * rate;
    const revenuePeriodEnd = revenueForecast * a.priorRevenueActualFactor;
    const pd = a.priorPd[rating];
    const lgd = a.priorLgd[rating];
    const expectedLoss = expo * pd * lgd;
    const loss = expectedLoss * a.chargeOffFactor[rating];
    const defaults = expo * pd;
    const recovered = defaults - loss;
    return {
      rating,
      exposure: expo,
      interestRate: rate,
      revenueForecast,
      revenuePeriodEnd,
      pd,
      lgd,
      expectedLoss,
      defaults,
      loss,
      recovered,
      recoveryRate: recovered / defaults,
      lossToRevenue: 0, // needs current revenue forecast; filled below
      lostFutureRevenue: 0,
    };
  });

  // --- Originations
  const originations: OriginationRow[] = RATINGS.map((rating) => {
    const count = a.origination.totalCount * a.origination.mix[rating];
    return {
      rating,
      count,
      amount: count * averageLoanSize,
      revenueForecast: count * averageLoanSize * a.interestRate[rating],
      potentialLoss: 0, // needs lossToRevenue; filled below
    };
  });

  // --- Current period: PD stepped up, LGD from realized recoveries
  const current: CurrentRatingRow[] = RATINGS.map((rating, i) => {
    const expo = exposure[rating];
    const rate = a.interestRate[rating];
    const pd = a.priorPd[rating] * a.pdAdjustmentFactor;
    const lgd = 1 - prior[i].recoveryRate;
    return {
      rating,
      exposure: expo,
      interestRate: rate,
      revenueForecast: expo * rate,
      pd,
      lgd,
      expectedLoss: expo * pd * lgd,
      futureExposure: expo * (1 - pd) + originations[i].amount,
    };
  });

  // Loss-to-revenue compares prior actual loss with the current revenue
  // forecast for the same rating; lost future revenue applies that ratio to
  // the revenue the defaulted cohort was generating.
  for (let i = 0; i < RATINGS.length; i++) {
    prior[i].lossToRevenue = prior[i].loss / current[i].revenueForecast;
    prior[i].lostFutureRevenue = prior[i].lossToRevenue * prior[i].revenuePeriodEnd;
    originations[i].potentialLoss =
      originations[i].revenueForecast * prior[i].lossToRevenue;
  }

  // --- Aggregates
  const curExpo = sum(current.map((r) => r.exposure));
  const priExpo = sum(prior.map((r) => r.exposure));
  const curEl = sum(current.map((r) => r.expectedLoss));
  const priEl = sum(prior.map((r) => r.expectedLoss));
  const curRevenue = sum(current.map((r) => r.revenueForecast));
  const priRevenue = sum(prior.map((r) => r.revenueForecast));

  const weightedPd = trend(
    weightedAvg(current.map((r) => r.pd), current.map((r) => r.exposure)),
    weightedAvg(prior.map((r) => r.pd), prior.map((r) => r.exposure)),
  );
  const weightedLgd = trend(
    weightedAvg(current.map((r) => r.lgd), current.map((r) => r.exposure)),
    weightedAvg(prior.map((r) => r.lgd), prior.map((r) => r.exposure)),
  );
  // Current yield nets expected loss (forecast); prior nets actual losses.
  const lossAdjustedYield = trend(
    (curRevenue - curEl) / curExpo,
    (sum(prior.map((r) => r.revenuePeriodEnd)) - sum(prior.map((r) => r.loss))) /
      priExpo,
  );

  const priorActuals = {
    defaults: sum(prior.map((r) => r.defaults)),
    recovered: sum(prior.map((r) => r.recovered)),
    chargeOffs: sum(prior.map((r) => r.loss)),
    recoveryRate: 0,
    lossToRevenue: 0,
    lostFutureRevenue: sum(prior.map((r) => r.lostFutureRevenue)),
  };
  priorActuals.recoveryRate = priorActuals.recovered / priorActuals.defaults;
  priorActuals.lossToRevenue = priorActuals.chargeOffs / curRevenue;

  const originationTotals = {
    count: sum(originations.map((o) => o.count)),
    amount: sum(originations.map((o) => o.amount)),
    revenueForecast: sum(originations.map((o) => o.revenueForecast)),
    potentialLoss: sum(originations.map((o) => o.potentialLoss)),
  };

  const waterfall = {
    revenueForecast: curRevenue,
    expectedLoss: curEl,
    lostFutureRevenue: priorActuals.lostFutureRevenue,
    originationRevenue: originationTotals.revenueForecast,
    expectedNewLoss: originationTotals.potentialLoss,
    riskAdjustedRevenue: 0,
  };
  waterfall.riskAdjustedRevenue =
    waterfall.revenueForecast -
    waterfall.expectedLoss -
    waterfall.lostFutureRevenue +
    waterfall.originationRevenue -
    waterfall.expectedNewLoss;

  const dRated = current[RATINGS.indexOf('D')];

  return {
    current,
    prior,
    originations,
    averageLoanSize,
    kpis: {
      usedExposure: trend(curExpo, priExpo),
      expectedLoss: trend(curEl, priEl),
      expectedLossRate: curEl / curExpo,
      weightedPd,
      weightedLgd,
      revenueForecast: trend(curRevenue, priRevenue),
      lossAdjustedYield,
    },
    priorActuals,
    originationTotals,
    expectedDefaultCount: a.customerCount * weightedPd.current,
    waterfall,
    incrementalRevenue:
      originationTotals.revenueForecast -
      originationTotals.potentialLoss -
      dRated.expectedLoss,
  };
}
