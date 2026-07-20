import type { Assumptions, PortfolioResult } from '../engine/types';
import type { MonteCarloResult } from '../engine/montecarlo';

function esc(v: string | number): string {
  const s = typeof v === 'number' ? String(v) : v;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function row(...cells: (string | number)[]): string {
  return cells.map(esc).join(',');
}

/** Builds a multi-section CSV of the current model outputs. */
export function buildCsv(
  r: PortfolioResult,
  a: Assumptions,
  mc: MonteCarloResult,
  sourceLabel: string,
): string {
  const lines: string[] = [];
  const k = r.kpis;

  lines.push(row('ECL Dashboard export'), row('Source', sourceLabel), '');

  lines.push(row('KPIs', 'Current', 'Prior', 'Change'));
  lines.push(row('Used exposure', k.usedExposure.current, k.usedExposure.prior, k.usedExposure.change));
  lines.push(row('Expected loss', k.expectedLoss.current, k.expectedLoss.prior, k.expectedLoss.change));
  lines.push(row('Weighted PD', k.weightedPd.current, k.weightedPd.prior, k.weightedPd.change));
  lines.push(row('Weighted LGD', k.weightedLgd.current, k.weightedLgd.prior, k.weightedLgd.change));
  lines.push(row('Revenue forecast', k.revenueForecast.current, k.revenueForecast.prior, k.revenueForecast.change));
  lines.push(row('Loss-adjusted yield', k.lossAdjustedYield.current, k.lossAdjustedYield.prior, k.lossAdjustedYield.change));
  lines.push('');

  lines.push(row('Current period', 'Exposure', 'Interest rate', 'Revenue forecast', 'PD', 'LGD', 'Expected loss', 'Future exposure'));
  for (const x of r.current) {
    lines.push(row(x.rating, x.exposure, x.interestRate, x.revenueForecast, x.pd, x.lgd, x.expectedLoss, x.futureExposure));
  }
  lines.push('');

  lines.push(row('Prior period', 'Exposure', 'Revenue period-end', 'PD', 'LGD', 'Expected loss', 'Defaults', 'Loss', 'Recovered', 'Recovery rate', 'Lost future revenue'));
  for (const x of r.prior) {
    lines.push(row(x.rating, x.exposure, x.revenuePeriodEnd, x.pd, x.lgd, x.expectedLoss, x.defaults, x.loss, x.recovered, x.recoveryRate, x.lostFutureRevenue));
  }
  lines.push('');

  lines.push(row('Originations', 'Count', 'Amount', 'Revenue forecast', 'Potential loss'));
  for (const o of r.originations) {
    lines.push(row(o.rating, o.count, o.amount, o.revenueForecast, o.potentialLoss));
  }
  lines.push('');

  const w = r.waterfall;
  lines.push(row('Risk-adjusted revenue waterfall', 'Value'));
  lines.push(row('Revenue forecast', w.revenueForecast));
  lines.push(row('Expected loss', -w.expectedLoss));
  lines.push(row('Lost future revenue', -w.lostFutureRevenue));
  lines.push(row('Origination revenue', w.originationRevenue));
  lines.push(row('Expected new loss', -w.expectedNewLoss));
  lines.push(row('Risk-adjusted revenue', w.riskAdjustedRevenue));
  lines.push('');

  lines.push(row('Monte Carlo loss distribution', 'Value'));
  lines.push(row('Trials', mc.trials));
  lines.push(row('Mean loss', mc.mean));
  lines.push(row('Unexpected loss (std dev)', mc.stdDev));
  lines.push(row('VaR 95%', mc.var95));
  lines.push(row('VaR 99%', mc.var99));
  lines.push(row('Economic capital (VaR99 - EL)', mc.econCapital));
  lines.push('');

  lines.push(row('Macro', 'Value'));
  lines.push(row('Consumer spending', a.macro.consumerSpending));
  lines.push(row('GDP growth', a.macro.gdpGrowth));
  lines.push(row('Inflation (PCE)', a.macro.inflationPce));
  lines.push(row('ISM PMI', a.macro.ismPmi));
  lines.push(row('Bond default rates', a.macro.bondDefaultRate));
  lines.push(row('US 10Y', a.macro.us10y));

  return lines.join('\n');
}

export function downloadCsv(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
