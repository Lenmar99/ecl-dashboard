import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { Rating } from '../engine/types';
import type { ChartTheme } from '../ui/theme';
import { fmtMoney, fmtMoneyFull, fmtPct } from '../ui/format';
import { VizTooltip } from './VizTooltip';

interface Slice {
  rating: Rating;
  value: number;
}

export function DonutMix({
  title,
  data,
  theme,
}: {
  title: string;
  data: Slice[];
  theme: ChartTheme;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="donut-block">
      <div className="donut-title">{title}</div>
      <ResponsiveContainer width="100%" height={210}>
        <PieChart margin={{ top: 14, right: 42, bottom: 14, left: 42 }}>
          <Pie
            data={data}
            dataKey="value"
            nameKey="rating"
            innerRadius="56%"
            outerRadius="80%"
            stroke={theme.surface}
            strokeWidth={2}
            isAnimationActive={false}
            labelLine={{ stroke: theme.baseline, strokeWidth: 1 }}
            label={({ name, percent, x, y, textAnchor }) =>
              (percent ?? 0) >= 0.04 ? (
                <text
                  x={x}
                  y={y}
                  textAnchor={textAnchor}
                  fill={theme.inkSecondary}
                  fontSize={10.5}
                >
                  {`${name} ${fmtPct((percent ?? 0), 0)}`}
                </text>
              ) : null
            }
          >
            {data.map((d) => (
              <Cell key={d.rating} fill={theme.rating[d.rating]} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as Slice;
              return (
                <VizTooltip
                  theme={theme}
                  title={`Rating ${p.rating}`}
                  rows={[
                    { swatch: theme.rating[p.rating], name: 'Exposure', value: fmtMoneyFull(p.value) },
                    { name: 'Share', value: fmtPct(p.value / total) },
                  ]}
                />
              );
            }}
          />
          {/* center total */}
          <text
            x="50%"
            y="47%"
            textAnchor="middle"
            fill={theme.inkPrimary}
            fontSize={18}
            fontWeight={600}
          >
            {fmtMoney(total)}
          </text>
          <text x="50%" y="58%" textAnchor="middle" fill={theme.inkMuted} fontSize={11}>
            total
          </text>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
