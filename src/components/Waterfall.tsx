import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PortfolioResult } from '../engine/types';
import type { ChartTheme } from '../ui/theme';
import { fmtMoney, fmtMoneyFull } from '../ui/format';
import { VizTooltip } from './VizTooltip';

type Kind = 'total' | 'up' | 'down';

/** Two-line x-axis tick so long step names don't collide. */
function WrappedTick({
  x,
  y,
  payload,
  fill,
}: {
  x?: number | string;
  y?: number | string;
  payload?: { value?: unknown };
  fill: string;
  // Recharts spreads many more tick props; accept and ignore them
  [extra: string]: unknown;
}) {
  const words = String(payload?.value ?? '').split(' ');
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && (last + ' ' + w).length <= 12) {
      lines[lines.length - 1] = `${last} ${w}`;
    } else {
      lines.push(w);
    }
  }
  return (
    <text x={x} y={y} textAnchor="middle" fill={fill} fontSize={11}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 10 : 12}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

interface Step {
  name: string;
  base: number;
  delta: number;
  signed: number;
  kind: Kind;
}

function buildSteps(w: PortfolioResult['waterfall']): Step[] {
  const steps: Step[] = [];
  let running = 0;
  const push = (name: string, value: number, kind: Kind) => {
    if (kind === 'total') {
      steps.push({ name, base: 0, delta: value, signed: value, kind });
      running = value;
    } else {
      const next = running + value;
      steps.push({
        name,
        base: Math.min(running, next),
        delta: Math.abs(value),
        signed: value,
        kind,
      });
      running = next;
    }
  };
  push('Revenue forecast', w.revenueForecast, 'total');
  push('Expected loss', -w.expectedLoss, 'down');
  push('Lost future revenue', -w.lostFutureRevenue, 'down');
  push('Origination revenue', w.originationRevenue, 'up');
  push('Expected new loss', -w.expectedNewLoss, 'down');
  steps.push({
    name: 'Risk-adjusted revenue',
    base: 0,
    delta: w.riskAdjustedRevenue,
    signed: w.riskAdjustedRevenue,
    kind: 'total',
  });
  return steps;
}

export function Waterfall({
  waterfall,
  theme,
}: {
  waterfall: PortfolioResult['waterfall'];
  theme: ChartTheme;
}) {
  const data = buildSteps(waterfall);
  const color = (k: Kind) =>
    k === 'total' ? theme.neutralBar : k === 'up' ? theme.blue : theme.red;

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 24, right: 8, left: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={theme.gridline} strokeWidth={1} />
        <XAxis
          dataKey="name"
          tickLine={false}
          axisLine={{ stroke: theme.baseline }}
          tick={(props) => <WrappedTick {...props} fill={theme.inkMuted} />}
          interval={0}
          height={38}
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
            const s = payload[0].payload as Step;
            return (
              <VizTooltip
                theme={theme}
                title={s.name}
                rows={[
                  {
                    swatch: color(s.kind),
                    name: s.kind === 'total' ? 'Total' : 'Contribution',
                    value: fmtMoneyFull(s.signed),
                  },
                ]}
              />
            );
          }}
        />
        {/* invisible riser positions each floating step */}
        <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="delta" stackId="w" barSize={40} radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((s) => (
            <Cell key={s.name} fill={color(s.kind)} />
          ))}
          <LabelList
            dataKey="signed"
            position="top"
            formatter={(v) => fmtMoney(v as number)}
            style={{ fill: theme.inkSecondary, fontSize: 11, fontWeight: 600 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
