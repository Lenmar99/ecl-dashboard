import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PortfolioResult, Rating } from '../engine/types';
import { RATINGS } from '../engine/types';
import type { ChartTheme } from '../ui/theme';
import { fmtPct } from '../ui/format';
import { VizTooltip } from './VizTooltip';

/**
 * Where each rating sits across the four flows — exposure, expected loss,
 * revenue, originations — as normalized 100% stacked rows. Makes the
 * workbook's point visible at a glance: C-/D carry ~80% of the expected loss
 * on ~37% of the exposure.
 */
export function ShareByRating({
  result,
  theme,
}: {
  result: PortfolioResult;
  theme: ChartTheme;
}) {
  const totals = {
    exposure: result.kpis.usedExposure.current,
    el: result.kpis.expectedLoss.current,
    revenue: result.kpis.revenueForecast.current,
    orig: result.originationTotals.amount,
  };
  const rows = [
    { measure: 'Exposure', get: (r: number) => result.current[r].exposure / totals.exposure },
    { measure: 'Expected loss', get: (r: number) => result.current[r].expectedLoss / totals.el },
    { measure: 'Revenue', get: (r: number) => result.current[r].revenueForecast / totals.revenue },
    { measure: 'Originations', get: (r: number) => result.originations[r].amount / totals.orig },
  ].map((row) => {
    const out: Record<string, number | string> = { measure: row.measure };
    RATINGS.forEach((rating, i) => (out[rating] = row.get(i)));
    return out;
  });

  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart
        data={rows}
        layout="vertical"
        margin={{ top: 4, right: 12, left: 8, bottom: 0 }}
        barSize={22}
      >
        <CartesianGrid horizontal={false} stroke={theme.gridline} strokeWidth={1} />
        <XAxis
          type="number"
          domain={[0, 1]}
          ticks={[0, 0.25, 0.5, 0.75, 1]}
          tickFormatter={(v) => fmtPct(v, 0)}
          tickLine={false}
          axisLine={{ stroke: theme.baseline }}
          tick={{ fill: theme.inkMuted, fontSize: 11 }}
        />
        <YAxis
          type="category"
          dataKey="measure"
          tickLine={false}
          axisLine={false}
          tick={{ fill: theme.inkSecondary, fontSize: 11 }}
          width={92}
        />
        <Tooltip
          cursor={{ fill: theme.gridline, opacity: 0.35 }}
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            return (
              <VizTooltip
                theme={theme}
                title={String(label)}
                rows={RATINGS.map((r) => ({
                  swatch: theme.rating[r],
                  name: r,
                  value: fmtPct(Number(payload[0].payload[r])),
                }))}
              />
            );
          }}
        />
        {RATINGS.map((rating, i) => (
          <Bar
            key={rating}
            dataKey={rating}
            stackId="s"
            stroke={theme.surface}
            strokeWidth={2}
            radius={i === RATINGS.length - 1 ? [0, 4, 4, 0] : undefined}
            isAnimationActive={false}
          >
            {rows.map((row) => (
              <Cell key={String(row.measure)} fill={theme.rating[rating as Rating]} />
            ))}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
