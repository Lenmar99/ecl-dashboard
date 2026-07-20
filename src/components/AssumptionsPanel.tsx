import type { Assumptions, PerRating, Rating } from '../engine/types';
import { RATINGS } from '../engine/types';
import { ChartCard } from './ChartCard';
import { Field, NumBox, PctField } from './fields';
import { fmtPct } from '../ui/format';

interface Props {
  assumptions: Assumptions;
  onChange: (a: Assumptions) => void;
  onReset: () => void;
  dirty: boolean;
}

type RatingField =
  | 'portfolioMix'
  | 'interestRate'
  | 'priorPd'
  | 'priorLgd'
  | 'chargeOffFactor';

export function AssumptionsPanel({ assumptions: a, onChange, onReset, dirty }: Props) {
  const set = (patch: Partial<Assumptions>) => onChange({ ...a, ...patch });

  const setRating = (field: RatingField, rating: Rating, v: number) =>
    set({ [field]: { ...a[field], [rating]: v } } as Partial<Assumptions>);

  const setOrigMix = (rating: Rating, v: number) =>
    set({ origination: { ...a.origination, mix: { ...a.origination.mix, [rating]: v } } });

  const setMacro = (field: keyof Assumptions['macro'], v: number) =>
    set({ macro: { ...a.macro, [field]: v } });

  const mixSum = sumMix(a.portfolioMix);
  const origSum = sumMix(a.origination.mix);

  return (
    <>
      <section className="grid-2-1">
        <ChartCard
          title="Rating parameters"
          subtitle="The three levers per rating: default probability, recovery outcome, and exposure mix"
        >
          <div className="table-wrap">
            <table className="data-table edit-table">
              <thead>
                <tr>
                  <th>Rating</th>
                  <th className="num">Mix</th>
                  <th className="num">Interest rate</th>
                  <th className="num">Prior PD</th>
                  <th className="num">Prior LGD</th>
                  <th className="num" title="Actual charge-offs as a multiple of prior expected loss">
                    Charge-off ×
                  </th>
                </tr>
              </thead>
              <tbody>
                {RATINGS.map((r) => (
                  <tr key={r}>
                    <td>{r}</td>
                    <td className="num">
                      <NumBox
                        value={a.portfolioMix[r]}
                        onChange={(v) => setRating('portfolioMix', r, v)}
                        scale={100}
                        step={1}
                        min={0}
                        width={72}
                        ariaLabel={`${r} mix %`}
                      />
                    </td>
                    <td className="num">
                      <NumBox
                        value={a.interestRate[r]}
                        onChange={(v) => setRating('interestRate', r, v)}
                        scale={100}
                        step={0.1}
                        min={0}
                        width={72}
                        ariaLabel={`${r} interest rate %`}
                      />
                    </td>
                    <td className="num">
                      <NumBox
                        value={a.priorPd[r]}
                        onChange={(v) => setRating('priorPd', r, v)}
                        scale={100}
                        step={0.1}
                        min={0}
                        max={100}
                        width={72}
                        ariaLabel={`${r} prior PD %`}
                      />
                    </td>
                    <td className="num">
                      <NumBox
                        value={a.priorLgd[r]}
                        onChange={(v) => setRating('priorLgd', r, v)}
                        scale={100}
                        step={1}
                        min={0}
                        max={100}
                        width={72}
                        ariaLabel={`${r} prior LGD %`}
                      />
                    </td>
                    <td className="num">
                      <NumBox
                        value={a.chargeOffFactor[r]}
                        onChange={(v) => setRating('chargeOffFactor', r, v)}
                        step={0.05}
                        min={0}
                        width={72}
                        ariaLabel={`${r} charge-off factor`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">
            Mix weights apply to the total loan book: used exposure ={' '}
            {fmtPct(mixSum, 1)} of the book
            {Math.abs(mixSum - 1) > 0.001 ? ' (the workbook baseline itself sums to 101%)' : ''}.
          </p>
        </ChartCard>

        <div className="stack">
          <ChartCard title="Portfolio" subtitle="Book size and customer counts">
            <div className="field-grid">
              <Field
                label="Total loan book"
                value={a.totalLoanBook}
                onChange={(v) => set({ totalLoanBook: v })}
                scale={1e-6}
                suffix="$M"
                step={50}
                min={0}
                digits={0}
              />
              <Field
                label="Loans outstanding"
                value={a.totalLoanCount}
                onChange={(v) => set({ totalLoanCount: v })}
                step={5000}
                min={1}
                digits={0}
              />
              <Field
                label="Customers"
                value={a.customerCount}
                onChange={(v) => set({ customerCount: v })}
                step={5000}
                min={1}
                digits={0}
              />
            </div>
          </ChartCard>
          <ChartCard title="Model settings" subtitle="Period-to-period adjustments">
            <div className="field-grid">
              <PctField
                label="PD step-up vs prior"
                value={a.pdAdjustmentFactor - 1}
                onChange={(v) => set({ pdAdjustmentFactor: 1 + v })}
                digits={1}
              />
              <PctField
                label="Prior exposure vs current"
                value={a.priorExposureFactor}
                onChange={(v) => set({ priorExposureFactor: v })}
                step={1}
                digits={0}
              />
              <PctField
                label="Prior actual vs forecast revenue"
                value={a.priorRevenueActualFactor}
                onChange={(v) => set({ priorRevenueActualFactor: v })}
                step={1}
                digits={0}
              />
            </div>
          </ChartCard>
        </div>
      </section>

      <section className="grid-2-1">
        <ChartCard
          title="Originations"
          subtitle="New-business volume and target mix by rating"
        >
          <div className="field-grid">
            <Field
              label="New loans"
              value={a.origination.totalCount}
              onChange={(v) => set({ origination: { ...a.origination, totalCount: v } })}
              step={2500}
              min={0}
              digits={0}
            />
            {RATINGS.map((r) => (
              <Field
                key={r}
                label={`Target mix ${r}`}
                value={a.origination.mix[r]}
                onChange={(v) => setOrigMix(r, v)}
                scale={100}
                suffix="%"
                step={1}
                min={0}
                digits={1}
              />
            ))}
          </div>
          {Math.abs(origSum - 1) > 0.001 && (
            <p className="hint">
              Target mix sums to {fmtPct(origSum, 1)} — {fmtPct(origSum, 0)} of the planned
              loan count will be originated.
            </p>
          )}
        </ChartCard>
        <ChartCard title="Macro environment" subtitle="Readings shown on the dashboard">
          <div className="field-grid">
            <PctField
              label="Consumer spending"
              value={a.macro.consumerSpending}
              onChange={(v) => setMacro('consumerSpending', v)}
            />
            <PctField
              label="GDP growth"
              value={a.macro.gdpGrowth}
              onChange={(v) => setMacro('gdpGrowth', v)}
            />
            <PctField
              label="Inflation (PCE)"
              value={a.macro.inflationPce}
              onChange={(v) => setMacro('inflationPce', v)}
            />
            <Field
              label="ISM PMI"
              value={a.macro.ismPmi}
              onChange={(v) => setMacro('ismPmi', v)}
              step={0.5}
              digits={1}
            />
            <PctField
              label="Bond default rates"
              value={a.macro.bondDefaultRate}
              onChange={(v) => setMacro('bondDefaultRate', v)}
            />
            <PctField
              label="US 10Y"
              value={a.macro.us10y}
              onChange={(v) => setMacro('us10y', v)}
            />
          </div>
          <div className="panel-actions">
            <button className="btn" onClick={onReset} disabled={!dirty}>
              Reset edits
            </button>
          </div>
        </ChartCard>
      </section>
    </>
  );
}

function sumMix(mix: PerRating<number>): number {
  return RATINGS.reduce((s, r) => s + mix[r], 0);
}
