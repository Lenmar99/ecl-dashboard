import type { ChartTheme } from '../ui/theme';

export interface TooltipRow {
  swatch?: string;
  name: string;
  value: string;
}

interface Props {
  theme: ChartTheme;
  title?: string;
  rows: TooltipRow[];
}

/** Shared tooltip body so every chart's hover layer looks identical. */
export function VizTooltip({ theme, title, rows }: Props) {
  return (
    <div
      style={{
        background: theme.surface,
        border: `1px solid ${theme.gridline}`,
        borderRadius: 8,
        padding: '8px 10px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
        fontSize: 12,
        color: theme.inkPrimary,
        pointerEvents: 'none',
      }}
    >
      {title && (
        <div style={{ color: theme.inkSecondary, marginBottom: 4, fontWeight: 600 }}>
          {title}
        </div>
      )}
      {rows.map((r) => (
        <div
          key={r.name}
          style={{ display: 'flex', alignItems: 'center', gap: 6, lineHeight: '18px' }}
        >
          {r.swatch && (
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                background: r.swatch,
                flexShrink: 0,
              }}
            />
          )}
          <span style={{ color: theme.inkSecondary }}>{r.name}</span>
          <span style={{ marginLeft: 'auto', fontVariantNumeric: 'tabular-nums', paddingLeft: 12 }}>
            {r.value}
          </span>
        </div>
      ))}
    </div>
  );
}
