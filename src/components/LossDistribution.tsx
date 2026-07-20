import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonteCarloResult } from '../engine/montecarlo';
import type { ChartTheme } from '../ui/theme';
import { fmtMoney, fmtPct } from '../ui/format';
import { StatTile } from './StatTile';
import { VizTooltip } from './VizTooltip';

interface Props {
  mc: MonteCarloResult;
  theme: ChartTheme;
  correlation: number;
  trials: number;
  onCorrelationChange: (v: number) => void;
  onTrialsChange: (v: number) => void;
}

/**
 * Simulated portfolio loss distribution with expected loss and VaR markers —
 * the "VaR" the original workbook was named for but never computed.
 */
export function LossDistribution({
  mc,
  theme,
  correlation,
  trials,
  onCorrelationChange,
  onTrialsChange,
}: Props) {
  const data = mc.histogram.map((b) => ({ loss: b.loss, share: b.share }));

  return (
    <div className="loss-dist">
      <div className="tile-row tile-row-6">
        <StatTile compact label="Expected loss (mean)" value={fmtMoney(mc.mean)} />
        <StatTile compact label="Unexpected loss (σ)" value={fmtMoney(mc.stdDev)} />
        <StatTile compact label="VaR 95%" value={fmtMoney(mc.var95)} />
        <StatTile compact label="VaR 99%" value={fmtMoney(mc.var99)} />
        <StatTile
          compact
          label="Economic capital"
          value={fmtMoney(mc.econCapital)}
          sub="VaR 99% − EL"
        />
        <div className="tile tile-compact mc-controls">
          <div className="tile-label">Simulation</div>
          <div className="mc-controls-row">
            <label className="mc-control">
              <span>ρ</span>
              <input
                type="number"
                className="num-box"
                style={{ width: 60 }}
                value={+(correlation * 100).toFixed(0)}
                min={1}
                max={60}
                step={1}
                aria-label="Asset correlation %"
                onChange={(e) => {
                  const n = e.target.valueAsNumber;
                  if (!Number.isNaN(n)) onCorrelationChange(Math.min(60, Math.max(1, n)) / 100);
                }}
              />
              <span>%</span>
            </label>
            <label className="mc-control">
              <span>trials</span>
              <select
                className="num-box"
                value={trials}
                onChange={(e) => onTrialsChange(Number(e.target.value))}
                aria-label="Number of trials"
              >
                <option value={2500}>2.5K</option>
                <option value={10000}>10K</option>
                <option value={50000}>50K</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 24, right: 12, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={theme.gridline} strokeWidth={1} />
          <XAxis
            dataKey="loss"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={fmtMoney}
            tickLine={false}
            axisLine={{ stroke: theme.baseline }}
            tick={{ fill: theme.inkMuted, fontSize: 11 }}
            tickCount={7}
          />
          <YAxis
            tickFormatter={(v) => fmtPct(v, 1)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: theme.inkMuted, fontSize: 11 }}
            width={48}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as (typeof data)[number];
              return (
                <VizTooltip
                  theme={theme}
                  title={`Loss ≈ ${fmtMoney(d.loss)}`}
                  rows={[{ swatch: theme.blue, name: 'Share of trials', value: fmtPct(d.share, 2) }]}
                />
              );
            }}
          />
          <Area
            dataKey="share"
            stroke={theme.blue}
            strokeWidth={2}
            fill={theme.blue}
            fillOpacity={0.1}
            isAnimationActive={false}
          />
          <ReferenceLine
            x={mc.mean}
            stroke={theme.neutralBar}
            strokeWidth={1.5}
            label={{ value: 'EL', position: 'top', fill: theme.inkSecondary, fontSize: 11 }}
          />
          <ReferenceLine
            x={mc.var95}
            stroke={theme.red}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            label={{ value: 'VaR 95', position: 'top', fill: theme.inkSecondary, fontSize: 11 }}
          />
          <ReferenceLine
            x={mc.var99}
            stroke={theme.red}
            strokeWidth={1.5}
            label={{ value: 'VaR 99', position: 'top', fill: theme.inkSecondary, fontSize: 11 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
