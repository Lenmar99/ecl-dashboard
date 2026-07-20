import { makeRng } from './simulate';

/**
 * Monte Carlo credit-loss simulation using a one-factor Gaussian copula
 * (Vasicek) model. Each trial draws one systematic factor Z (the state of
 * the economy); every rating bucket's default rate moves with it:
 *
 *   PD(Z) = Phi((Phi^-1(pd) - sqrt(rho) * Z) / sqrt(1 - rho))
 *
 * Bucket loss is exposure x PD(Z) x LGD (large-homogeneous-portfolio
 * approximation within each rating). Aggregating across ratings under the
 * shared factor produces the classic right-skewed loss distribution from
 * which VaR percentiles and unexpected loss are read.
 */

export interface LossBucket {
  exposure: number;
  pd: number;
  lgd: number;
}

export interface MonteCarloParams {
  trials: number;
  /** Asset correlation rho (Basel corporate range is roughly 0.12-0.24) */
  assetCorrelation: number;
  seed: number;
  /** Number of histogram bins for the density curve */
  bins?: number;
}

export interface HistogramBin {
  /** Bin center, in dollars of loss */
  loss: number;
  /** Share of trials landing in this bin */
  share: number;
}

export interface MonteCarloResult {
  trials: number;
  /** Mean simulated loss — converges to analytic expected loss */
  mean: number;
  /** Unexpected loss: standard deviation of the loss distribution */
  stdDev: number;
  var95: number;
  var99: number;
  /** Economic capital: VaR99 minus expected loss */
  econCapital: number;
  histogram: HistogramBin[];
}

/** Standard normal CDF via Abramowitz & Stegun 7.1.26 erf approximation. */
export function normCdf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const erf =
    1 -
    (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t *
      Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

/** Inverse standard normal CDF (Acklam's rational approximation). */
export function normInv(p: number): number {
  if (p <= 0 || p >= 1) throw new Error('normInv domain: 0 < p < 1');
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687,
    138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866,
    66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996,
    3.754408661907416];
  const pl = 0.02425;
  if (p < pl) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - pl) return -normInv(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function quantile(sorted: number[], q: number): number {
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1));
  return sorted[idx];
}

export function simulateLossDistribution(
  buckets: LossBucket[],
  params: MonteCarloParams,
): MonteCarloResult {
  const { trials, assetCorrelation: rho, seed, bins = 48 } = params;
  const rng = makeRng(seed);
  const sqrtRho = Math.sqrt(rho);
  const sqrtOneMinusRho = Math.sqrt(1 - rho);

  // Precompute per-bucket threshold and severity
  const active = buckets.filter((b) => b.exposure > 0 && b.pd > 0 && b.pd < 1);
  const thresholds = active.map((b) => normInv(b.pd));
  const severities = active.map((b) => b.exposure * b.lgd);

  const losses = new Float64Array(trials);
  for (let t = 0; t < trials; t++) {
    // Box-Muller for the systematic factor
    const u1 = Math.max(rng(), 1e-12);
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * rng());
    let loss = 0;
    for (let i = 0; i < active.length; i++) {
      const condPd = normCdf((thresholds[i] - sqrtRho * z) / sqrtOneMinusRho);
      loss += severities[i] * condPd;
    }
    losses[t] = loss;
  }

  const sorted = Array.from(losses).sort((x, y) => x - y);
  const mean = sorted.reduce((s, x) => s + x, 0) / trials;
  const variance = sorted.reduce((s, x) => s + (x - mean) * (x - mean), 0) / trials;
  const var95 = quantile(sorted, 0.95);
  const var99 = quantile(sorted, 0.99);

  // Histogram over [min, 99.5th percentile] so the extreme tail doesn't
  // flatten the visible distribution
  const lo = sorted[0];
  const hi = Math.max(quantile(sorted, 0.995), lo + 1);
  const width = (hi - lo) / bins;
  const counts = new Array<number>(bins).fill(0);
  let shown = 0;
  for (const x of sorted) {
    if (x > hi) break;
    const idx = Math.min(bins - 1, Math.floor((x - lo) / width));
    counts[idx]++;
    shown++;
  }
  const histogram: HistogramBin[] = counts.map((c, i) => ({
    loss: lo + (i + 0.5) * width,
    share: c / trials,
  }));
  void shown;

  return {
    trials,
    mean,
    stdDev: Math.sqrt(variance),
    var95,
    var99,
    econCapital: var99 - mean,
    histogram,
  };
}
