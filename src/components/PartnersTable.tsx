import type { Partner } from '../engine/partners';
import type { ChartTheme } from '../ui/theme';
import { fmtMoney, fmtPct } from '../ui/format';

export function PartnersTable({
  partners,
  totalExposure,
  theme,
}: {
  partners: Partner[];
  totalExposure: number;
  theme: ChartTheme;
}) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Rating</th>
            <th className="num">Exposure</th>
            <th className="num">Revenue</th>
            <th className="num">% of book</th>
          </tr>
        </thead>
        <tbody>
          {partners.map((p) => (
            <tr key={p.name}>
              <td>{p.name}</td>
              <td>
                <span className="rating-chip">
                  <span
                    className="legend-swatch"
                    style={{ background: theme.rating[p.rating] }}
                  />
                  {p.rating}
                </span>
              </td>
              <td className="num">{fmtMoney(p.exposure)}</td>
              <td className="num">{fmtMoney(p.revenue)}</td>
              <td className="num">{fmtPct(p.exposure / totalExposure, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
