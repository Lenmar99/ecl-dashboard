import type { MacroIndicators } from '../engine/types';
import { fmtPct } from '../ui/format';
import { StatTile } from './StatTile';

export function MacroPanel({ macro }: { macro: MacroIndicators }) {
  return (
    <div className="tile-row tile-row-6">
      <StatTile compact label="Consumer spending" value={fmtPct(macro.consumerSpending, 2)} />
      <StatTile compact label="GDP growth" value={fmtPct(macro.gdpGrowth, 2)} />
      <StatTile compact label="Inflation (PCE)" value={fmtPct(macro.inflationPce, 1)} />
      <StatTile compact label="ISM PMI" value={macro.ismPmi.toFixed(1)} />
      <StatTile compact label="Bond default rates" value={fmtPct(macro.bondDefaultRate, 2)} />
      <StatTile compact label="US 10Y" value={fmtPct(macro.us10y, 2)} />
    </div>
  );
}
