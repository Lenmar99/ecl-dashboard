import { useMemo, useState } from 'react';
import {
  computeCreditLimit,
  loanFee,
  MATURITIES,
  TRADE_CLASSES,
  type MaturityMonths,
} from '../engine/creditLimit';
import type { Rating } from '../engine/types';
import { RATINGS } from '../engine/types';
import { ChartCard } from './ChartCard';
import { Field, PctField } from './fields';
import { fmtMoneyFull, fmtPct } from '../ui/format';
import { StatTile } from './StatTile';

/**
 * Prospect credit-limit tool from the workbook's "CL Calcualtions" sheet:
 * benchmark margin by class of trade -> payment capacity -> limits, with the
 * loan-fee matrix by rating and maturity.
 */
export function CreditLimitCalc() {
  const [classIdx, setClassIdx] = useState(1); // Merchant Wholesalers, the workbook example
  const [margin, setMargin] = useState(TRADE_CLASSES[1].operatingMargin);
  const [revenue, setRevenue] = useState(TRADE_CLASSES[1].typicalRevenue);
  const [rating, setRating] = useState<Rating>('B');
  const [maturity, setMaturity] = useState<MaturityMonths>(12);
  const [elRate, setElRate] = useState(0.1);
  const [utilization, setUtilization] = useState(0.3);

  const pickClass = (idx: number) => {
    setClassIdx(idx);
    setMargin(TRADE_CLASSES[idx].operatingMargin);
    setRevenue(TRADE_CLASSES[idx].typicalRevenue);
  };

  const r = useMemo(
    () =>
      computeCreditLimit({
        operatingMargin: margin,
        annualizedRevenue: revenue,
        expectedLossRate: elRate,
        utilization,
        rating,
        maturityMonths: maturity,
      }),
    [margin, revenue, elRate, utilization, rating, maturity],
  );

  return (
    <ChartCard
      title="Credit limit calculator"
      subtitle="Prospect limits from benchmark operating margins, with the loan-fee matrix by rating and maturity"
    >
      <div className="calc-grid">
        <div className="field-grid calc-inputs">
          <label className="field">
            <span className="field-label">Class of trade</span>
            <select
              className="num-box select-box"
              value={classIdx}
              onChange={(e) => pickClass(Number(e.target.value))}
            >
              {TRADE_CLASSES.map((t, i) => (
                <option key={t.name} value={i}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <PctField label="Operating margin" value={margin} onChange={setMargin} digits={1} />
          <Field
            label="Annualized revenue"
            value={revenue}
            onChange={setRevenue}
            scale={1e-3}
            suffix="$K"
            step={50}
            min={0}
            digits={0}
          />
          <label className="field">
            <span className="field-label">Risk rating</span>
            <select
              className="num-box select-box"
              value={rating}
              onChange={(e) => setRating(e.target.value as Rating)}
            >
              {RATINGS.map((rr) => (
                <option key={rr}>{rr}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Maturity</span>
            <select
              className="num-box select-box"
              value={maturity}
              onChange={(e) => setMaturity(Number(e.target.value) as MaturityMonths)}
            >
              {MATURITIES.map((m) => (
                <option key={m} value={m}>
                  {m} months
                </option>
              ))}
            </select>
          </label>
          <PctField label="Expected loss haircut" value={elRate} onChange={setElRate} step={1} digits={0} />
          <PctField label="Line utilization" value={utilization} onChange={setUtilization} step={1} digits={0} />
        </div>

        <div className="calc-results">
          <div className="tile-row tile-row-2">
            <StatTile
              compact
              label="Credit limit (conservative)"
              value={fmtMoneyFull(r.baseLimit)}
              sub="50% × margin × revenue"
            />
            <StatTile
              compact
              label="Credit limit (adjusted)"
              value={fmtMoneyFull(r.adjustedLimit)}
              sub="EL haircut, grossed up for utilization"
            />
            <StatTile
              compact
              label="Max supportable loan"
              value={fmtMoneyFull(r.maxSupportableLoan)}
              sub={`payments fit ${maturity}-month capacity`}
            />
            <StatTile
              compact
              label="Monthly payment"
              value={fmtMoneyFull(r.monthlyPayment)}
              sub={`at ${fmtPct(r.fee, 2)} total fee`}
            />
          </div>

          <div className="table-wrap">
            <table className="data-table fee-matrix">
              <thead>
                <tr>
                  <th>Fee by maturity</th>
                  {RATINGS.map((rr) => (
                    <th key={rr} className="num">
                      {rr}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MATURITIES.map((m) => (
                  <tr key={m}>
                    <td>{m} months</td>
                    {RATINGS.map((rr) => (
                      <td
                        key={rr}
                        className={`num${m === maturity && rr === rating ? ' cell-active' : ''}`}
                      >
                        {fmtPct(loanFee(m, rr), 2)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ChartCard>
  );
}
