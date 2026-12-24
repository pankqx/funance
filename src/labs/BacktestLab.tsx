import { useMemo, useState } from 'react';
import CandleChart, { type Marker } from '../components/CandleChart';
import { generateSeries, INSTRUMENTS, SCENARIOS } from '../lib/market';
import { runBacktest, STRATEGIES, type BacktestResult, type StrategyId } from '../lib/backtest';
import { buildStudies, type StudyId } from '../lib/studies';
import { LineSvg, Legend, Slider, Stat } from '../components/ui';
import { num, pct, rupees, rupeesShort } from '../lib/format';
import { awardBadge } from '../lib/store';
import LabShell from './LabShell';

const STUDY_FOR: Record<StrategyId, StudyId[]> = {
  'ma-cross': ['ema21', 'sma50'],
  breakout: ['donchian'],
  supertrend: ['supertrend'],
  'rsi-revert': ['rsi', 'sma200'],
  'bb-revert': ['bb'],
  'buy-hold': [],
};

function StatsGrid({ r, label }: { r: BacktestResult; label?: string }) {
  const s = r.stats;
  return (
    <div className="stats">
      {label && <Stat label="Test" value={label} />}
      <Stat label="Total return" value={pct(s.totalReturnPct)} tone={s.totalReturnPct >= 0 ? 'up' : 'down'} />
      <Stat label="CAGR" value={pct(s.cagrPct)} sub="per ~250-bar year" />
      <Stat label="Max drawdown" value={pct(s.maxDrawdownPct)} tone="down" />
      <Stat label="Trades" value={s.trades} sub={`in market ${s.exposurePct.toFixed(0)}% of the time`} />
      <Stat label="Win rate" value={`${s.winRatePct.toFixed(0)}%`} />
      <Stat label="Avg win / loss" value={`${s.avgWinPct.toFixed(1)}% / ${s.avgLossPct.toFixed(1)}%`} />
      <Stat label="Profit factor" value={Number.isFinite(s.profitFactor) ? s.profitFactor.toFixed(2) : '∞'} sub="gross wins ÷ gross losses" tone={s.profitFactor > 1 ? 'up' : 'down'} />
      <Stat label="Sharpe (rough)" value={s.sharpe.toFixed(2)} />
      <Stat label="Costs paid" value={rupees(s.costsPaid)} tone="down" />
    </div>
  );
}

export default function BacktestLab() {
  const [inst, setInst] = useState(INSTRUMENTS[2].id);
  const [scen, setScen] = useState(SCENARIOS[0].id);
  const [seed, setSeed] = useState(101);
  const [strat, setStrat] = useState<StrategyId>('ma-cross');
  const def = STRATEGIES.find((s) => s.id === strat)!;
  const [params, setParams] = useState<Record<string, Record<string, number>>>(() => Object.fromEntries(STRATEGIES.map((s) => [s.id, Object.fromEntries(s.params.map((p) => [p.key, p.def]))])));
  const [capital, setCapital] = useState(100000);
  const [cost, setCost] = useState(0.1);
  const [stopAtr, setStopAtr] = useState(0);
  const [alloc, setAlloc] = useState(100);
  const [oos, setOos] = useState<{ label: string; result: BacktestResult; bh: BacktestResult } | null>(null);

  const instrument = INSTRUMENTS.find((i) => i.id === inst)!;
  const scenario = SCENARIOS.find((s) => s.id === scen)!;
  const candles = useMemo(() => generateSeries(instrument, scenario, seed), [instrument, scenario, seed]);
  const opt = { capital, costPct: cost / 100, stopAtr, allocation: alloc / 100 };
  const p = params[strat];
  const result = useMemo(() => runBacktest(candles, strat, p, opt), [candles, strat, p, capital, cost, stopAtr, alloc]); // eslint-disable-line react-hooks/exhaustive-deps
  const bh = useMemo(() => runBacktest(candles, 'buy-hold', {}, opt), [candles, capital, cost, stopAtr, alloc]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useMemo(() => buildStudies(candles, STUDY_FOR[strat]), [candles, strat]);
  const markers: Marker[] = useMemo(() => result.trades.flatMap((t) => [
    { i: t.entryIdx, price: candles[t.entryIdx].l, kind: 'buy' as const },
    { i: t.exitIdx, price: candles[t.exitIdx].h, kind: t.reason === 'stop' ? ('stop' as const) : ('exit' as const) },
  ]), [result, candles]);

  const setParam = (k: string, v: number) => {
    setParams((all) => ({ ...all, [strat]: { ...all[strat], [k]: v } }));
    setOos(null);
  };

  const runUnseen = () => {
    const others = SCENARIOS.filter((s) => s.id !== scen);
    const sc = others[Math.floor(Math.random() * others.length)];
    const c2 = generateSeries(instrument, sc, seed + 7919);
    setOos({ label: `${sc.name} (unseen)`, result: runBacktest(c2, strat, p, opt), bh: runBacktest(c2, 'buy-hold', {}, opt) });
    awardBadge('backtester');
  };

  return (
    <LabShell title="Strategy Backtester" intro="Pick a strategy, tune it, and see how it would have done on a simulated market, including costs and stops. Then test the same settings on an unseen market to see whether you found an edge or just fitted the noise.">
      <div className="card">
        <div className="toolbar">
          <div className="field">
            <label htmlFor="b-strat">Strategy</label>
            <select id="b-strat" value={strat} onChange={(e) => { setStrat(e.target.value as StrategyId); setOos(null); }}>
              {STRATEGIES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-inst">Instrument</label>
            <select id="b-inst" value={inst} onChange={(e) => { setInst(e.target.value); setOos(null); }}>
              {INSTRUMENTS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-scen">Market regime (in-sample)</label>
            <select id="b-scen" value={scen} onChange={(e) => { setScen(e.target.value); setOos(null); }}>
              {SCENARIOS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <button className="btn" type="button" onClick={() => { setSeed((s) => s + 1); setOos(null); }}>New path ↻</button>
        </div>
        <p className="muted">{def.blurb}</p>
        <div className="grid3">
          {def.params.map((pp) => (
            <Slider key={pp.key} label={pp.label} value={p[pp.key]} min={pp.min} max={pp.max} step={pp.step} onChange={(v) => setParam(pp.key, v)} />
          ))}
          <Slider label="Cost per side" value={cost} min={0} max={0.5} step={0.01} onChange={(v) => { setCost(v); setOos(null); }} format={(v) => `${v.toFixed(2)}%`} />
          <Slider label="Stop-loss" value={stopAtr} min={0} max={6} step={0.5} onChange={(v) => { setStopAtr(v); setOos(null); }} format={(v) => (v ? `${v} ATR` : 'none')} />
          <Slider label="Capital per trade" value={alloc} min={10} max={100} step={5} onChange={(v) => { setAlloc(v); setOos(null); }} format={(v) => `${v}%`} />
          <Slider label="Starting capital" value={capital} min={10000} max={1000000} step={10000} onChange={(v) => { setCapital(v); setOos(null); }} format={rupeesShort} />
        </div>
      </div>

      <div className="card">
        <h3>Equity curve</h3>
        <LineSvg series={[{ values: result.equity, color: 'var(--accent)' }, { values: bh.equity, color: 'var(--muted)', dash: '5 4', width: 1.6 }]} yLabel={rupeesShort} />
        <Legend items={[{ color: 'var(--accent)', label: def.name }, { color: 'var(--muted)', label: 'Buy & hold' }]} />
        <StatsGrid r={result} />
        <p className="muted" style={{ fontSize: '0.85rem' }}>Buy & hold on the same data: {pct(bh.stats.totalReturnPct)} with a {pct(bh.stats.maxDrawdownPct)} max drawdown. Signals act on the next bar's open, so there is no look-ahead.</p>
      </div>

      <div className="card">
        <h3>Trades on the chart</h3>
        <CandleChart candles={candles} overlays={st.overlays} bands={st.bands} panels={st.panels} markers={markers} height={320} initialCount={200} />
      </div>

      <div className="card">
        <div className="row-between">
          <h3 style={{ margin: 0 }}>Overfitting check</h3>
          <button className="btn primary" type="button" onClick={runUnseen}>Test on unseen market</button>
        </div>
        <p className="muted">Runs your exact settings on a different market regime and path you have never seen. If results collapse, the settings were fitted to noise.</p>
        {oos && (
          <>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Metric</th><th>In-sample ({scenario.name})</th><th>{oos.label}</th></tr></thead>
                <tbody>
                  <tr><td>Total return</td><td className="num">{pct(result.stats.totalReturnPct)}</td><td className="num">{pct(oos.result.stats.totalReturnPct)}</td></tr>
                  <tr><td>Buy & hold</td><td className="num">{pct(bh.stats.totalReturnPct)}</td><td className="num">{pct(oos.bh.stats.totalReturnPct)}</td></tr>
                  <tr><td>Max drawdown</td><td className="num">{pct(result.stats.maxDrawdownPct)}</td><td className="num">{pct(oos.result.stats.maxDrawdownPct)}</td></tr>
                  <tr><td>Win rate</td><td className="num">{result.stats.winRatePct.toFixed(0)}%</td><td className="num">{oos.result.stats.winRatePct.toFixed(0)}%</td></tr>
                  <tr><td>Profit factor</td><td className="num">{num(result.stats.profitFactor)}</td><td className="num">{num(oos.result.stats.profitFactor)}</td></tr>
                  <tr><td>Trades</td><td className="num">{result.stats.trades}</td><td className="num">{oos.result.stats.trades}</td></tr>
                </tbody>
              </table>
            </div>
            <LineSvg series={[{ values: oos.result.equity, color: 'var(--accent2)' }, { values: oos.bh.equity, color: 'var(--muted)', dash: '5 4', width: 1.6 }]} yLabel={rupeesShort} />
          </>
        )}
      </div>

      <div className="card">
        <h3>Trade list ({result.trades.length})</h3>
        <div className="tbl-wrap" style={{ maxHeight: 320, overflow: 'auto' }}>
          <table className="tbl">
            <thead><tr><th>#</th><th>Entry bar</th><th>Exit bar</th><th>Entry</th><th>Exit</th><th>P&L</th><th>%</th><th>Exit by</th></tr></thead>
            <tbody>
              {result.trades.map((t, i) => (
                <tr key={i}>
                  <td>{i + 1}</td><td>D{t.entryIdx + 1}</td><td>D{t.exitIdx + 1}</td><td className="num">{num(t.entry)}</td><td className="num">{num(t.exit)}</td>
                  <td className={`num ${t.pnl >= 0 ? 'tag-up' : 'tag-down'}`}>{rupees(t.pnl)}</td><td className="num">{pct(t.pnlPct)}</td><td>{t.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LabShell>
  );
}
