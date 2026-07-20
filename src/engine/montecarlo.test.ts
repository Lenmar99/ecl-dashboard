import { describe, expect, it } from 'vitest';
import { normCdf, normInv, simulateLossDistribution } from './montecarlo';
import { applyScenario } from './scenarios';
import { computePortfolio } from './calc';
import { BASELINE_ASSUMPTIONS } from './baseline';

describe('normal distribution helpers', () => {
  it('normCdf matches known values', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 6);
    expect(normCdf(1.6449)).toBeCloseTo(0.95, 3);
    expect(normCdf(2.3263)).toBeCloseTo(0.99, 3);
    expect(normCdf(-1.6449)).toBeCloseTo(0.05, 3);
  });

  it('normInv inverts normCdf', () => {
    for (const p of [0.01, 0.05, 0.5, 0.95, 0.99]) {
      expect(normCdf(normInv(p))).toBeCloseTo(p, 4);
    }
  });
});

describe('simulateLossDistribution', () => {
  const buckets = computePortfolio(BASELINE_ASSUMPTIONS).current.map((r) => ({
    exposure: r.exposure,
    pd: r.pd,
    lgd: r.lgd,
  }));
  const analyticEl = computePortfolio(BASELINE_ASSUMPTIONS).kpis.expectedLoss.current;

  it('is deterministic for a given seed', () => {
    const p = { trials: 2000, assetCorrelation: 0.15, seed: 7 };
    expect(simulateLossDistribution(buckets, p)).toEqual(simulateLossDistribution(buckets, p));
  });

  it('mean converges to the analytic expected loss', () => {
    const r = simulateLossDistribution(buckets, {
      trials: 20_000,
      assetCorrelation: 0.15,
      seed: 42,
    });
    expect(r.mean).toBeGreaterThan(analyticEl * 0.97);
    expect(r.mean).toBeLessThan(analyticEl * 1.03);
  });

  it('produces ordered, right-skewed risk metrics', () => {
    const r = simulateLossDistribution(buckets, {
      trials: 10_000,
      assetCorrelation: 0.15,
      seed: 1,
    });
    expect(r.var95).toBeGreaterThan(r.mean);
    expect(r.var99).toBeGreaterThan(r.var95);
    expect(r.econCapital).toBeCloseTo(r.var99 - r.mean, 6);
    expect(r.stdDev).toBeGreaterThan(0);
  });

  it('higher correlation fattens the tail', () => {
    const lo = simulateLossDistribution(buckets, { trials: 10_000, assetCorrelation: 0.05, seed: 5 });
    const hi = simulateLossDistribution(buckets, { trials: 10_000, assetCorrelation: 0.3, seed: 5 });
    expect(hi.var99).toBeGreaterThan(lo.var99);
  });

  it('histogram shares cover nearly all trials', () => {
    const r = simulateLossDistribution(buckets, {
      trials: 10_000,
      assetCorrelation: 0.15,
      seed: 9,
    });
    const total = r.histogram.reduce((s, b) => s + b.share, 0);
    expect(total).toBeGreaterThan(0.99); // only the >99.5th-percentile tail is cut
    expect(total).toBeLessThanOrEqual(1.000001);
  });
});

describe('applyScenario', () => {
  const el = (a: typeof BASELINE_ASSUMPTIONS) =>
    computePortfolio(a).kpis.expectedLoss.current;

  it('orders expected loss: expansion < base < recession', () => {
    const base = el(BASELINE_ASSUMPTIONS);
    expect(el(applyScenario(BASELINE_ASSUMPTIONS, 'recession'))).toBeGreaterThan(base);
    expect(el(applyScenario(BASELINE_ASSUMPTIONS, 'expansion'))).toBeLessThan(base);
    expect(applyScenario(BASELINE_ASSUMPTIONS, 'base')).toBe(BASELINE_ASSUMPTIONS);
  });

  it('keeps recoveries non-negative under stress', () => {
    const r = computePortfolio(applyScenario(BASELINE_ASSUMPTIONS, 'recession'));
    for (const row of r.prior) {
      expect(row.recovered).toBeGreaterThanOrEqual(0);
      expect(row.recoveryRate).toBeGreaterThanOrEqual(0);
    }
    // current LGD = 1 - recovery rate must stay inside (0, 1]
    for (const row of r.current) {
      expect(row.lgd).toBeGreaterThan(0);
      expect(row.lgd).toBeLessThanOrEqual(1);
    }
  });
});
