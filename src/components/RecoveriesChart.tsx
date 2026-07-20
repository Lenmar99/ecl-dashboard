import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PriorRatingRow } from '../engine/types';
import type { ChartTheme } from '../ui/theme';
import { fmtMoney, fmtMoneyFull, fmtPct } from '../ui/format';
import { VizTooltip } from './VizTooltip';
import { PairLegend } from './RatingLegend';

/**
 * Prior-period defaults per rating, split into what was recovered and what
 * charged off — a stacked bar whose height is the defaulted balance.
 */
export function RecoveriesChart({
  prior,
  theme,
}: {
  prior: PriorRatingRow[];
  theme: ChartTheme;
}) {
  const data = prior.map((r) => ({
    rating: r.rating,
    recovered: r.recovered,
    loss: r.loss,
    recoveryRate: r.recoveryRate,
  }));
  return (
    <>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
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
              const d = payload[0].payload as (typeof data)[number];
              return (
                <VizTooltip
                  theme={theme}
                  title={`Rating ${d.rating}`}
                  rows={[
                    { swatch: theme.blue, name: 'Recovered', value: fmtMoneyFull(d.recovered) },
                    { swatch: theme.red, name: 'Charge-offs', value: fmtMoneyFull(d.loss) },
                    { name: 'Recovery rate', value: fmtPct(d.recoveryRate) },
                  ]}
                />
              );
            }}
          />
          <Bar
            dataKey="recovered"
            stackId="d"
            fill={theme.blue}
            barSize={24}
            stroke={theme.surface}
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Bar
            dataKey="loss"
            stackId="d"
            fill={theme.red}
            barSize={24}
            radius={[4, 4, 0, 0]}
            stroke={theme.surface}
            strokeWidth={2}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
      <PairLegend
        items={[
          { color: theme.blue, label: 'Recovered' },
          { color: theme.red, label: 'Charge-offs' },
        ]}
      />
    </>
  );
}
