import { describe, expect, it } from 'vitest';
import { computePortfolio } from './calc';
import { BASELINE_ASSUMPTIONS } from './baseline';
import { simulateAssumptions } from './simulate';
import { RATINGS } from './types';

// Every expected value below is taken verbatim from "VaR Dashboard v05.xlsx"
// (cached formula results), so these tests prove the engine reproduces the
// workbook.
describe('computePortfolio on workbook baseline', () => {
  const r = computePortfolio(BASELINE_ASSUMPTIONS);

  it('reproduces current-period exposures and revenue', () => {
    expect(r.current.map((x) => x.exposure)).toEqual([
      150_000_000, 405_000_000, 405_000_000, 405_000_000, 150_000_000,
    ]);
    expect(r.kpis.usedExposure.current).toBe(1_515_000_000);
    expect(r.kpis.usedExposure.prior).toBe(1_363_500_000);
    expect(r.kpis.usedExposure.change).toBeCloseTo(0.1111111111, 8);
    expect(r.kpis.revenueForecast.current).toBeCloseTo(303_000_000, 4);
    expect(r.kpis.revenueForecast.prior).toBeCloseTo(272_700_000, 4);
  });

  it('reproduces per-rating current PDs and LGDs', () => {
    const pds = r.current.map((x) => x.pd);
    [0.021, 0.042, 0.063, 0.084, 0.21].forEach((v, i) =>
      expect(pds[i]).toBeCloseTo(v, 10),
    );
    const lgds = r.current.map((x) => x.lgd);
    [0.075, 0.1575, 0.21, 0.5, 0.63].forEach((v, i) =>
      expect(lgds[i]).toBeCloseTo(v, 10),
    );
  });

  it('reproduces expected loss per rating and in total', () => {
    const els = r.current.map((x) => x.expectedLoss);
    [236_250, 2_679_075, 5_358_150, 17_010_000, 19_845_000].forEach((v, i) =>
      expect(els[i]).toBeCloseTo(v, 4),
    );
    expect(r.kpis.expectedLoss.current).toBeCloseTo(45_128_475, 4);
    expect(r.kpis.expectedLoss.prior).toBeCloseTo(42_498_000, 4);
    expect(r.kpis.expectedLoss.change).toBeCloseTo(0.0618964421855, 10);
    expect(r.kpis.expectedLossRate).toBeCloseTo(45_128_475 / 1_515_000_000, 10);
  });

  it('reproduces weighted PD, weighted LGD, and loss-adjusted yield', () => {
    expect(r.kpis.weightedPd.current).toBeCloseTo(0.07339603960396039, 12);
    expect(r.kpis.weightedPd.prior).toBeCloseTo(0.06990099009900991, 12);
    expect(r.kpis.weightedPd.change).toBeCloseTo(0.05, 10);
    expect(r.kpis.weightedLgd.current).toBeCloseTo(0.3017079207920792, 12);
    expect(r.kpis.weightedLgd.prior).toBeCloseTo(0.3331683168316832, 12);
    expect(r.kpis.weightedLgd.change).toBeCloseTo(-0.09442793462109966, 12);
    expect(r.kpis.lossAdjustedYield.current).toBeCloseTo(0.17021222772277228, 12);
    expect(r.kpis.lossAdjustedYield.prior).toBeCloseTo(0.18163069306930693, 12);
    expect(r.kpis.lossAdjustedYield.change).toBeCloseTo(-0.06286638647674803, 12);
  });

  it('reproduces prior-period defaults, recoveries, and charge-offs', () => {
    expect(r.priorActuals.defaults).toBeCloseTo(95_310_000, 4);
    expect(r.priorActuals.recovered).toBeCloseTo(56_628_450, 4);
    expect(r.priorActuals.chargeOffs).toBeCloseTo(38_681_550, 4);
    expect(r.priorActuals.recoveryRate).toBeCloseTo(0.5941501416430595, 12);
    expect(r.priorActuals.lossToRevenue).toBeCloseTo(0.1276618811881188, 12);
    const recoveryRates = r.prior.map((x) => x.recoveryRate);
    [0.925, 0.8425, 0.79, 0.5, 0.37].forEach((v, i) =>
      expect(recoveryRates[i]).toBeCloseTo(v, 10),
    );
  });

  it('reproduces lost future revenue from defaulted customers', () => {
    const lost = r.prior.map((x) => x.lostFutureRevenue);
    [191_362.5, 2_170_050.75, 4_340_101.5, 13_778_100, 16_074_450].forEach(
      (v, i) => expect(lost[i]).toBeCloseTo(v, 2),
    );
    expect(r.priorActuals.lostFutureRevenue).toBeCloseTo(36_554_064.75, 2);
  });

  it('reproduces origination KPIs', () => {
    expect(r.averageLoanSize).toBeCloseTo(7_142.857142857143, 8);
    expect(r.originationTotals.count).toBe(52_500);
    expect(r.originationTotals.amount).toBeCloseTo(375_000_000, 4);
    expect(r.originationTotals.revenueForecast).toBeCloseTo(61_800_000, 4);
    expect(r.originationTotals.potentialLoss).toBeCloseTo(3_364_875, 4);
    const amounts = r.originations.map((o) => o.amount);
    [75_000_000, 187_500_000, 75_000_000, 37_500_000, 0].forEach((v, i) =>
      expect(amounts[i]).toBeCloseTo(v, 4),
    );
    const potentialLosses = r.originations.map((o) => o.potentialLoss);
    [101_250, 1_063_125, 850_500, 1_350_000, 0].forEach((v, i) =>
      expect(potentialLosses[i]).toBeCloseTo(v, 2),
    );
  });

  it('reproduces the risk-adjusted revenue waterfall', () => {
    expect(r.waterfall.revenueForecast).toBeCloseTo(303_000_000, 4);
    expect(r.waterfall.expectedLoss).toBeCloseTo(45_128_475, 4);
    expect(r.waterfall.lostFutureRevenue).toBeCloseTo(36_554_064.75, 2);
    expect(r.waterfall.originationRevenue).toBeCloseTo(61_800_000, 4);
    expect(r.waterfall.expectedNewLoss).toBeCloseTo(3_364_875, 4);
    expect(r.waterfall.riskAdjustedRevenue).toBeCloseTo(279_752_585.25, 2);
  });

  it('reproduces future exposure per rating (fixing the workbook #REF! rows)', () => {
    // A and B come from live workbook formulas; C, C-, D are the cached
    // values from before the source rows were deleted.
    const fut = r.current.map((x) => x.futureExposure);
    [221_850_000, 575_490_000, 454_485_000, 408_480_000, 118_500_000].forEach(
      (v, i) => expect(fut[i]).toBeCloseTo(v, 4),
    );
  });

  it('reproduces derived dashboard tiles', () => {
    expect(r.expectedDefaultCount).toBeCloseTo(14_679.207920792078, 6);
    expect(r.incrementalRevenue).toBeCloseTo(38_590_125, 4);
  });
});

describe('simulateAssumptions', () => {
  it('is deterministic for a given seed and varies across seeds', () => {
    const a1 = simulateAssumptions(42);
    const a2 = simulateAssumptions(42);
    const b = simulateAssumptions(7);
    expect(a1).toEqual(a2);
    expect(a1.totalLoanBook).not.toBe(b.totalLoanBook);
  });

  it('produces internally consistent inputs', () => {
    for (const seed of [1, 2, 3, 99, 12345]) {
      const a = simulateAssumptions(seed);
      const mixSum = RATINGS.reduce((s, r) => s + a.portfolioMix[r], 0);
      const origSum = RATINGS.reduce((s, r) => s + a.origination.mix[r], 0);
      expect(mixSum).toBeCloseTo(1, 10);
      expect(origSum).toBeCloseTo(1, 10);
      // PD and LGD must not improve as ratings get worse
      for (let i = 1; i < RATINGS.length; i++) {
        expect(a.priorPd[RATINGS[i]]).toBeGreaterThanOrEqual(
          a.priorPd[RATINGS[i - 1]],
        );
        expect(a.priorLgd[RATINGS[i]]).toBeGreaterThanOrEqual(
          a.priorLgd[RATINGS[i - 1]],
        );
      }
    }
  });

  it('feeds the engine without producing degenerate outputs', () => {
    for (const seed of [1, 42, 2026]) {
      const r = computePortfolio(simulateAssumptions(seed));
      expect(r.kpis.usedExposure.current).toBeGreaterThan(0);
      expect(r.kpis.expectedLoss.current).toBeGreaterThan(0);
      expect(r.kpis.weightedLgd.current).toBeGreaterThan(0);
      expect(r.kpis.weightedLgd.current).toBeLessThan(1);
      expect(r.waterfall.riskAdjustedRevenue).toBeLessThan(
        r.waterfall.revenueForecast + r.waterfall.originationRevenue,
      );
      for (const row of r.current) {
        expect(row.expectedLoss).toBeGreaterThanOrEqual(0);
        expect(row.futureExposure).toBeGreaterThan(0);
      }
    }
  });
});
