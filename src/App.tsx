import { useMemo, useRef, useState } from 'react';
import { BASELINE_ASSUMPTIONS } from './engine/baseline';
import { computePortfolio } from './engine/calc';
import { simulateLossDistribution } from './engine/montecarlo';
import { simulatePartners } from './engine/partners';
import { applyScenario, SCENARIOS, type ScenarioId } from './engine/scenarios';
import { simulateAssumptions } from './engine/simulate';
import type { Assumptions } from './engine/types';
import { AssumptionsPanel } from './components/AssumptionsPanel';
import { ChartCard } from './components/ChartCard';
import { CreditLimitCalc } from './components/CreditLimitCalc';
import { DonutMix } from './components/DonutMix';
import { LossDistribution } from './components/LossDistribution';
import { MacroPanel } from './components/MacroPanel';
import { OriginationsChart } from './components/OriginationsChart';
import { PartnersTable } from './components/PartnersTable';
import { RatingLegend } from './components/RatingLegend';
import { RecoveriesChart } from './components/RecoveriesChart';
import { ShareByRating } from './components/ShareByRating';
import { StatTile } from './components/StatTile';
import { Waterfall } from './components/Waterfall';
import { useChartTheme } from './ui/theme';
import { buildCsv, downloadCsv } from './ui/csv';
import { fmtInt, fmtMoney, fmtPct } from './ui/format';

type View = 'dashboard' | 'assumptions';

export default function App() {
  const theme = useChartTheme();
  const [view, setView] = useState<View>(() =>
    new URLSearchParams(window.location.search).get('view') === 'assumptions'
      ? 'assumptions'
      : 'dashboard',
  );
  const [assumptions, setAssumptions] = useState<Assumptions>(BASELINE_ASSUMPTIONS);
  const [sourceLabel, setSourceLabel] = useState('workbook baseline');
  const [partnerSeed, setPartnerSeed] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [seedInput, setSeedInput] = useState('42');
  const [scenario, setScenario] = useState<ScenarioId>(() => {
    const s = new URLSearchParams(window.location.search).get('scenario');
    return s === 'recession' || s === 'expansion' ? s : 'base';
  });
  const [mcCorrelation, setMcCorrelation] = useState(0.15);
  const [mcTrials, setMcTrials] = useState(10_000);
  const sourceRef = useRef<Assumptions>(BASELINE_ASSUMPTIONS);

  const loadSource = (a: Assumptions, label: string, seed: number) => {
    sourceRef.current = a;
    setAssumptions(a);
    setSourceLabel(label);
    setPartnerSeed(seed);
    setDirty(false);
  };

  const simulate = (seed: number) => {
    loadSource(simulateAssumptions(seed), `simulated (seed ${seed})`, seed);
    setSeedInput(String(seed));
  };

  const editAssumptions = (a: Assumptions) => {
    setAssumptions(a);
    setDirty(true);
  };

  // Mixes are weights on the loan book, deliberately not normalized: the
  // workbook's own mix sums to 101%, which is why used exposure ($1.515B)
  // exceeds the nominal $1.5B book.
  const model = useMemo(() => applyScenario(assumptions, scenario), [assumptions, scenario]);
  const r = useMemo(() => computePortfolio(model), [model]);
  const partners = useMemo(() => simulatePartners(partnerSeed, model), [partnerSeed, model]);
  const mc = useMemo(
    () =>
      simulateLossDistribution(
        r.current.map((x) => ({ exposure: x.exposure, pd: x.pd, lgd: x.lgd })),
        { trials: mcTrials, assetCorrelation: mcCorrelation, seed: 12345 + partnerSeed },
      ),
    [r, mcTrials, mcCorrelation, partnerSeed],
  );

  const exportCsv = () => {
    const label =
      (dirty ? 'edited, from ' : '') +
      sourceLabel +
      (scenario !== 'base' ? ` — ${scenario} scenario` : '');
    downloadCsv(
      `ecl-export-${new Date().toISOString().slice(0, 10)}.csv`,
      buildCsv(r, model, mc, label),
    );
  };

  const k = r.kpis;
  const pa = r.priorActuals;
  const ot = r.originationTotals;
  const isBaseline = !dirty && sourceLabel === 'workbook baseline';

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>ECL Dashboard</h1>
          <p className="header-sub">
            Expected credit loss and exposure across the rated portfolio ·{' '}
            {dirty ? `edited · from ${sourceLabel}` : sourceLabel}
            {scenario !== 'base' && ` · ${scenario} scenario`}
          </p>
        </div>
        <div className="controls">
          <nav className="tabs">
            <button
              className={view === 'dashboard' ? 'tab tab-active' : 'tab'}
              onClick={() => setView('dashboard')}
            >
              Dashboard
            </button>
            <button
              className={view === 'assumptions' ? 'tab tab-active' : 'tab'}
              onClick={() => setView('assumptions')}
            >
              Assumptions &amp; tools
            </button>
          </nav>
          <button
            className={isBaseline ? 'btn btn-active' : 'btn'}
            onClick={() => loadSource(BASELINE_ASSUMPTIONS, 'workbook baseline', 0)}
          >
            Baseline
          </button>
          <input
            className="seed-input"
            type="number"
            value={seedInput}
            onChange={(e) => setSeedInput(e.target.value)}
            aria-label="Simulation seed"
          />
          <button className="btn" onClick={() => simulate(Number(seedInput) || 0)}>
            Simulate
          </button>
          <button
            className="btn"
            onClick={() => simulate(Math.floor(Math.random() * 100_000))}
            title="Simulate with a random seed"
          >
            Shuffle
          </button>
        </div>
      </header>

      <div className="toolbar">
        <span className="toolbar-label">Scenario</span>
        <nav className="tabs">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              className={scenario === s.id ? 'tab tab-active' : 'tab'}
              onClick={() => setScenario(s.id)}
            >
              {s.label}
            </button>
          ))}
        </nav>
        {scenario !== 'base' && (
          <span className="hint toolbar-hint">
            Stress applied on top of the current assumptions
          </span>
        )}
        <button className="btn toolbar-export" onClick={exportCsv}>
          Export CSV
        </button>
      </div>

      {view === 'dashboard' ? (
        <>
          <section className="tile-row tile-row-6">
            <StatTile
              label="Used CL exposure"
              value={fmtMoney(k.usedExposure.current)}
              delta={k.usedExposure.change}
              upIsGood
            />
            <StatTile
              label="Expected loss"
              value={fmtMoney(k.expectedLoss.current)}
              delta={k.expectedLoss.change}
              upIsGood={false}
              sub={`${fmtPct(k.expectedLossRate, 2)} of exposure`}
            />
            <StatTile
              label="Probability of default"
              value={fmtPct(k.weightedPd.current, 2)}
              delta={k.weightedPd.change}
              upIsGood={false}
              sub="exposure-weighted"
            />
            <StatTile
              label="Loss given default"
              value={fmtPct(k.weightedLgd.current, 1)}
              delta={k.weightedLgd.change}
              upIsGood={false}
              sub="exposure-weighted"
            />
            <StatTile
              label="Revenue (forecast)"
              value={fmtMoney(k.revenueForecast.current)}
              delta={k.revenueForecast.change}
              upIsGood
            />
            <StatTile
              label="Loss-adjusted yield"
              value={fmtPct(k.lossAdjustedYield.current, 2)}
              delta={k.lossAdjustedYield.change}
              upIsGood
            />
          </section>

          <section className="grid-2-1">
            <ChartCard
              title="Risk-adjusted revenue"
              subtitle="Forecast revenue after expected losses, defaulted-customer revenue attrition, and new business"
            >
              <Waterfall waterfall={r.waterfall} theme={theme} />
            </ChartCard>
            <ChartCard
              title="Portfolio mix by rating"
              subtitle="Exposure today vs projected after defaults and originations"
            >
              <div className="donut-pair">
                <DonutMix
                  title="Current"
                  data={r.current.map((x) => ({ rating: x.rating, value: x.exposure }))}
                  theme={theme}
                />
                <DonutMix
                  title="Future"
                  data={r.current.map((x) => ({
                    rating: x.rating,
                    value: x.futureExposure,
                  }))}
                  theme={theme}
                />
              </div>
              <RatingLegend theme={theme} />
            </ChartCard>
          </section>

          <section className="grid-3">
            <ChartCard
              title="Defaults: recovered vs charge-offs"
              subtitle="Prior period actuals by rating"
            >
              <RecoveriesChart prior={r.prior} theme={theme} />
            </ChartCard>
            <ChartCard
              title="Originations"
              subtitle="Projected revenue and potential loss from new business"
            >
              <OriginationsChart originations={r.originations} theme={theme} />
            </ChartCard>
            <ChartCard
              title="Rating concentration"
              subtitle="Each rating's share of the portfolio's key flows"
            >
              <ShareByRating result={r} theme={theme} />
              <RatingLegend theme={theme} />
            </ChartCard>
          </section>

          <section>
            <ChartCard
              title="Loss distribution (Monte Carlo)"
              subtitle="One-factor Vasicek simulation of portfolio credit losses — expected loss, VaR, and economic capital"
            >
              <LossDistribution
                mc={mc}
                theme={theme}
                correlation={mcCorrelation}
                trials={mcTrials}
                onCorrelationChange={setMcCorrelation}
                onTrialsChange={setMcTrials}
              />
            </ChartCard>
          </section>

          <section className="tile-row tile-row-6">
            <StatTile
              compact
              label="Defaults (prior period)"
              value={fmtMoney(pa.defaults)}
              sub={`${fmtPct(pa.defaults / k.usedExposure.current, 1)} of exposure`}
            />
            <StatTile
              compact
              label="Recovered"
              value={fmtMoney(pa.recovered)}
              sub={`${fmtPct(pa.recoveryRate, 1)} recovery rate`}
            />
            <StatTile
              compact
              label="Charge-offs"
              value={fmtMoney(pa.chargeOffs)}
              sub={`${fmtPct(pa.lossToRevenue, 1)} of revenue`}
            />
            <StatTile
              compact
              label="Expected defaults"
              value={fmtInt(r.expectedDefaultCount)}
              sub="customers"
            />
            <StatTile
              compact
              label="Originations"
              value={fmtMoney(ot.amount)}
              sub={`${fmtInt(ot.count)} new loans`}
            />
            <StatTile
              compact
              label="Incremental revenue"
              value={fmtMoney(r.incrementalRevenue)}
              sub="net of new + D-rated losses"
            />
          </section>

          <section className="grid-2-1">
            <ChartCard
              title="Top-10 exposure relationships"
              subtitle="Largest credit relationships in the book (simulated)"
            >
              <PartnersTable
                partners={partners}
                totalExposure={k.usedExposure.current}
                theme={theme}
              />
            </ChartCard>
            <ChartCard title="Macro environment" subtitle="Latest readings feeding the outlook">
              <MacroPanel macro={model.macro} />
            </ChartCard>
          </section>
        </>
      ) : (
        <>
          <AssumptionsPanel
            assumptions={assumptions}
            onChange={editAssumptions}
            onReset={() => {
              setAssumptions(sourceRef.current);
              setDirty(false);
            }}
            dirty={dirty}
          />
          <CreditLimitCalc />
          <div className="impact-bar">
            <span className="impact-title">Live impact</span>
            <span className="impact-item">
              Expected loss <strong>{fmtMoney(k.expectedLoss.current)}</strong>
            </span>
            <span className="impact-item">
              Weighted PD <strong>{fmtPct(k.weightedPd.current, 2)}</strong>
            </span>
            <span className="impact-item">
              Weighted LGD <strong>{fmtPct(k.weightedLgd.current, 1)}</strong>
            </span>
            <span className="impact-item">
              Loss-adj. yield <strong>{fmtPct(k.lossAdjustedYield.current, 2)}</strong>
            </span>
            <span className="impact-item">
              Risk-adj. revenue <strong>{fmtMoney(r.waterfall.riskAdjustedRevenue)}</strong>
            </span>
          </div>
        </>
      )}

      <footer className="footer">
        ECL = exposure × probability of default × loss given default, per rating. Prior-period
        recoveries set current LGDs; PDs step {fmtStep(model.pdAdjustmentFactor)} on
        prior-period charge-off experience. Simulated data — not real portfolio figures.
      </footer>
    </div>
  );
}

function fmtStep(f: number): string {
  const pct = (f - 1) * 100;
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
}
