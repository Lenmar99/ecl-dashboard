import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { OriginationRow } from '../engine/types';
import type { ChartTheme } from '../ui/theme';
import { fmtInt, fmtMoney, fmtMoneyFull } from '../ui/format';
import { VizTooltip } from './VizTooltip';
import { PairLegend } from './RatingLegend';

/** Projected revenue vs potential loss from new originations, per rating. */
export function OriginationsChart({
  originations,
  theme,
}: {
  originations: OriginationRow[];
  theme: ChartTheme;
}) {
  return (
    <>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={originations} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barGap={2}>
          <CartesianGrid vertical={false} stroke={theme.gridline} strokeWidth={1} />
          <XAxis
            dataKey="rating"
            tickLine={false}
            axisLine={{ stroke: theme.baseline }}
            tick={{ fill: theme.inkMuted, fontSize: 11 }}
          />
          <YAxis
            tickFormatter={fmtMoney}
            tickLine={false}
            axisLine={false}
            tick={{ fill: theme.inkMuted, fontSize: 11 }}
            width={52}
          />
          <Tooltip
            cursor={{ fill: theme.gridline, opacity: 0.35 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as OriginationRow;
              return (
                <VizTooltip
                  theme={theme}
                  title={`Rating ${d.rating}`}
                  rows={[
                    { swatch: theme.blue, name: 'Revenue forecast', value: fmtMoneyFull(d.revenueForecast) },
                    { swatch: theme.red, name: 'Potential loss', value: fmtMoneyFull(d.potentialLoss) },
                    { name: 'New loans', value: fmtInt(d.count) },
                    { name: 'Amount', value: fmtMoneyFull(d.amount) },
                  ]}
                />
              );
            }}
          />
          <Bar
            dataKey="revenueForecast"
            fill={theme.blue}
            barSize={18}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey="potentialLoss"
            fill={theme.red}
            barSize={18}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
      <PairLegend
        items={[
          { color: theme.blue, label: 'Revenue forecast' },
          { color: theme.red, label: 'Potential loss' },
        ]}
      />
    </>
  );
}
