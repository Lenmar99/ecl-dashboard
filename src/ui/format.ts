/** $1.52B / $303M / $45.1M / $101K — compact money for tiles and axes. */
export function fmtMoney(v: number): string {
  const sign = v < 0 ? '-' : '';
  const a = Math.abs(v);
  if (a >= 1e9) return `${sign}$${trim(a / 1e9)}B`;
  if (a >= 1e6) return `${sign}$${trim(a / 1e6)}M`;
  if (a >= 1e3) return `${sign}$${trim(a / 1e3)}K`;
  return `${sign}$${Math.round(a)}`;
}

function trim(x: number): string {
  const s = x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2);
  return s.replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
}

/** Full-precision money for tooltips and tables: $45,128,475 */
export function fmtMoneyFull(v: number): string {
  return `$${Math.round(v).toLocaleString('en-US')}`;
}

export function fmtPct(v: number, digits = 1): string {
  return `${(v * 100).toFixed(digits)}%`;
}

/** Signed percent for deltas: +5.0% / -9.4% */
export function fmtDelta(v: number, digits = 1): string {
  return `${v >= 0 ? '+' : ''}${(v * 100).toFixed(digits)}%`;
}

export function fmtInt(v: number): string {
  return Math.round(v).toLocaleString('en-US');
}
