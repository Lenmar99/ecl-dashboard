import type { Assumptions, PerRating } from './types';
import { RATINGS } from './types';

export type ScenarioId = 'base' | 'recession' | 'expansion';

export const SCENARIOS: { id: ScenarioId; label: string }[] = [
  { id: 'base', label: 'Base' },
  { id: 'recession', label: 'Recession' },
  { id: 'expansion', label: 'Expansion' },
];

function scaleRatings(
  values: PerRating<number>,
  factor: number,
  cap: (r: (typeof RATINGS)[number]) => number,
): PerRating<number> {
  const out = {} as PerRating<number>;
  for (const r of RATINGS) out[r] = Math.min(values[r] * factor, cap(r));
  return out;
}

/**
 * Applies a macro scenario on top of the current assumptions. Recession
 * stresses default probabilities and recovery outcomes and slows new
 * business; expansion does the opposite. Charge-off factors are capped so
 * implied recovery rates stay positive (loss <= defaulted balance).
 */
export function applyScenario(a: Assumptions, scenario: ScenarioId): Assumptions {
  if (scenario === 'base') return a;

  if (scenario === 'recession') {
    return {
      ...a,
      priorPd: scaleRatings(a.priorPd, 1.35, () => 0.95),
      // worse recoveries: higher charge-offs vs expected loss, capped so
      // lgd x factor <= 0.98 (recovery rate stays >= 2%)
      chargeOffFactor: scaleRatings(a.chargeOffFactor, 1.25, (r) => 0.98 / a.priorLgd[r]),
      pdAdjustmentFactor: Math.min(a.pdAdjustmentFactor * 1.1, 1.5),
      origination: {
        ...a.origination,
        totalCount: Math.round(a.origination.totalCount * 0.75),
      },
      macro: {
        consumerSpending: -0.012,
        gdpGrowth: -0.03,
        inflationPce: a.macro.inflationPce + 0.01,
        ismPmi: 43,
        bondDefaultRate: Math.min(a.macro.bondDefaultRate * 2.2, 0.12),
        us10y: Math.max(a.macro.us10y - 0.005, 0.001),
      },
    };
  }

  // expansion
  return {
    ...a,
    priorPd: scaleRatings(a.priorPd, 0.8, () => 0.95),
    chargeOffFactor: scaleRatings(a.chargeOffFactor, 0.85, (r) => 0.98 / a.priorLgd[r]),
    pdAdjustmentFactor: Math.max(a.pdAdjustmentFactor * 0.95, 0.85),
    origination: {
      ...a.origination,
      totalCount: Math.round(a.origination.totalCount * 1.2),
    },
    macro: {
      consumerSpending: 0.025,
      gdpGrowth: 0.028,
      inflationPce: Math.max(a.macro.inflationPce - 0.015, 0.005),
      ismPmi: 58,
      bondDefaultRate: a.macro.bondDefaultRate * 0.7,
      us10y: a.macro.us10y + 0.003,
    },
  };
}
