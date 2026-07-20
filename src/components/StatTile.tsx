import { fmtDelta } from '../ui/format';

interface Props {
  label: string;
  value: string;
  /** Relative change vs prior period */
  delta?: number;
  /** Whether an increase is favorable (colors the delta) */
  upIsGood?: boolean;
  /** Small line under the value, e.g. a ratio or context */
  sub?: string;
  compact?: boolean;
}

export function StatTile({ label, value, delta, upIsGood = true, sub, compact }: Props) {
  const good = delta !== undefined && (delta >= 0) === upIsGood;
  return (
    <div className={`tile${compact ? ' tile-compact' : ''}`}>
      <div className="tile-label">{label}</div>
      <div className="tile-value">{value}</div>
      {(delta !== undefined || sub) && (
        <div className="tile-foot">
          {delta !== undefined && (
            <span className={`tile-delta ${good ? 'delta-good' : 'delta-bad'}`}>
              {delta >= 0 ? '▲' : '▼'} {fmtDelta(delta)}
            </span>
          )}
          {sub && <span className="tile-sub">{sub}</span>}
        </div>
      )}
    </div>
  );
}
