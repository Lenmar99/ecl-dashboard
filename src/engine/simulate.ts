import type { Assumptions, PerRating, Rating } from './types';
import { RATINGS } from './types';
import { BASELINE_ASSUMPTIONS } from './baseline';

/** Deterministic PRNG (mulberry32) so a given seed always yields the same book. */
export function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/** Multiplies base by a uniform factor in [1 - spread, 1 + spread]. */
function jitter(rng: () => number, base: number, spread: number): number {
  return base * (1 + (rng() * 2 - 1) * spread);
}

function jitterPerRating(
  rng: () => number,
  base: PerRating<number>,
  spread: number,
  lo = -Infinity,
  hi = Infinity,
): PerRating<number> {
  const out = {} as PerRating<number>;
  for (const r of RATINGS) out[r] = clamp(jitter(rng, base[r], spread), lo, hi);
  return out;
}

/** Rescales shares so they sum to 1 while keeping their relative sizes. */
function normalizeMix(mix: PerRating<number>): PerRating<number> {
  const total = RATINGS.reduce((s, r) => s + mix[r], 0);
  const out = {} as PerRating<number>;
  for (const r of RATINGS) out[r] = mix[r] / total;
  return out;
}

/**
 * Generates a plausible set of model inputs by jittering the workbook
 * baseline. Same seed -> same assumptions, so simulated dashboards are
 * reproducible and shareable by seed.
 */
export function simulateAssumptions(seed: number): Assumptions {
  const rng = makeRng(seed);
  const b = BASELINE_ASSUMPTIONS;

  // Keep PDs and LGDs monotonic across the rating scale: jitter each rating,
  // then enforce that riskier ratings are never better than safer ones.
  const priorPd = jitterPerRating(rng, b.priorPd, 0.25, 0.001, 0.5);
  const priorLgd = jitterPerRating(rng, b.priorLgd, 0.2, 0.02, 0.95);
  let prevPd = 0;
  let prevLgd = 0;
  for (const r of RATINGS) {
    priorPd[r] = prevPd = Math.max(priorPd[r], prevPd);
    priorLgd[r] = prevLgd = Math.max(priorLgd[r], prevLgd);
  }

  const gdpGrowth = clamp(b.macro.gdpGrowth + (rng() * 2 - 1) * 0.02, -0.06, 0.05);

  return {
    totalLoanBook: Math.round(jitter(rng, b.totalLoanBook, 0.15)),
    totalLoanCount: Math.round(jitter(rng, b.totalLoanCount, 0.1)),
    customerCount: Math.round(jitter(rng, b.customerCount, 0.1)),
    portfolioMix: normalizeMix(jitterPerRating(rng, b.portfolioMix, 0.3)),
    interestRate: jitterPerRating(rng, b.interestRate, 0.1, 0.01, 0.5),
    priorPd,
    // PD revision loosely tracks the cycle: worse GDP, bigger step-up.
    pdAdjustmentFactor: clamp(1.05 - gdpGrowth * 2 + (rng() * 2 - 1) * 0.05, 0.85, 1.35),
    priorLgd,
    chargeOffFactor: jitterPerRating(rng, b.chargeOffFactor, 0.25, 0.4, 1.6),
    priorExposureFactor: clamp(jitter(rng, b.priorExposureFactor, 0.08), 0.7, 1.1),
    priorRevenueActualFactor: clamp(jitter(rng, b.priorRevenueActualFactor, 0.05), 0.9, 1.2),
    origination: {
      totalCount: Math.round(jitter(rng, b.origination.totalCount, 0.25)),
      mix: normalizeMix({
        A: jitter(rng, b.origination.mix.A, 0.3),
        B: jitter(rng, b.origination.mix.B, 0.3),
        C: jitter(rng, b.origination.mix.C, 0.3),
        'C-': jitter(rng, b.origination.mix['C-'], 0.3),
        D: rng() < 0.2 ? 0.02 * rng() : 0, // usually no new D-rated business
      }),
    },
    macro: {
      consumerSpending: clamp(jitter(rng, b.macro.consumerSpending, 0.5), -0.02, 0.04),
      gdpGrowth,
      inflationPce: clamp(jitter(rng, b.macro.inflationPce, 0.4), 0, 0.12),
      ismPmi: clamp(jitter(rng, b.macro.ismPmi, 0.15), 35, 68),
      bondDefaultRate: clamp(jitter(rng, b.macro.bondDefaultRate, 0.4), 0.005, 0.08),
      us10y: clamp(jitter(rng, b.macro.us10y, 0.3), 0.005, 0.06),
    },
  };
}

export type { Rating };
