import { RATINGS } from '../engine/types';
import type { ChartTheme } from '../ui/theme';

/** Shared legend for every chart keyed by the A..D rating scale. */
export function RatingLegend({ theme }: { theme: ChartTheme }) {
  return (
    <div className="legend-row">
      {RATINGS.map((r) => (
        <span key={r} className="legend-item">
          <span className="legend-swatch" style={{ background: theme.rating[r] }} />
          {r}
        </span>
      ))}
    </div>
  );
}

export function PairLegend({
  items,
}: {
  items: { color: string; label: string }[];
}) {
  return (
    <div className="legend-row">
      {items.map((it) => (
        <span key={it.label} className="legend-item">
          <span className="legend-swatch" style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}
