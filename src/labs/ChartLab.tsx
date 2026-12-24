import { useMemo, useState } from 'react';
import CandleChart, { type HLine } from '../components/CandleChart';
import { generateSeries, INSTRUMENTS, SCENARIOS } from '../lib/market';
import { buildStudies, STUDIES, type StudyId } from '../lib/studies';
import { atr, closes, macd, rsi, sma } from '../lib/indicators';
import { num } from '../lib/format';
import LabShell from './LabShell';

function readout(c: ReturnType<typeof generateSeries>) {
  const cl = closes(c);
  const i = c.length - 1;
  const s50 = sma(cl, 50)[i];
  const s200 = sma(cl, 200)[i];
  const r = rsi(cl)[i];
  const m = macd(cl);
  const a = atr(c)[i];
  const out: { k: string; v: string }[] = [];
  const last = cl[i];
  if (s50 != null) out.push({ k: 'Trend (50-day)', v: last > s50 ? `Price above the 50-day average (${num(s50)}): short-to-medium trend up.` : `Price below the 50-day average (${num(s50)}): trend weak or down.` });
  if (s200 != null) out.push({ k: 'Long trend (200-day)', v: last > s200 ? 'Above the 200-day average: long-term uptrend.' : 'Below the 200-day average: long-term downtrend.' });
  if (r != null) out.push({ k: 'Momentum (RSI)', v: `RSI ${r.toFixed(1)}: ${r > 70 ? 'stretched up (strong, may cool off)' : r < 30 ? 'stretched down (weak, may bounce)' : r > 50 ? 'mildly bullish momentum' : 'mildly bearish momentum'}.` });
  const mh = m.hist[i];
  const mh1 = m.hist[i - 1];
  if (mh != null && mh1 != null) out.push({ k: 'MACD', v: `${(m.macd[i] ?? 0) > 0 ? 'Above zero' : 'Below zero'}, histogram ${mh > mh1 ? 'rising (momentum improving)' : 'falling (momentum fading)'}.` });
  if (a != null) out.push({ k: 'Volatility (ATR)', v: `Typical daily move about ${num(a)} (${((a / last) * 100).toFixed(2)}% of price). A 2-ATR stop would be ${num(2 * a)} away.` });
  return out;
}

export default function ChartLab() {
  const [inst, setInst] = useState(INSTRUMENTS[0].id);
  const [scen, setScen] = useState(SCENARIOS[0].id);
  const [seed, setSeed] = useState(7);
  const [on, setOn] = useState<StudyId[]>(['sma50', 'rsi']);
  const [lineMode, setLineMode] = useState(false);
  const [lines, setLines] = useState<number[]>([]);
  const [drawMode, setDrawMode] = useState(false);
  const instrument = INSTRUMENTS.find((i) => i.id === inst)!;
  const scenario = SCENARIOS.find((s) => s.id === scen)!;
  const candles = useMemo(() => generateSeries(instrument, scenario, seed), [instrument, scenario, seed]);
  const st = useMemo(() => buildStudies(candles, on), [candles, on]);
  const userLines: HLine[] = lines.map((p) => ({ price: p, color: '#38bdf8', label: 'my level', dash: [2, 3] }));
  const info = useMemo(() => readout(candles), [candles]);
  const toggle = (id: StudyId) => setOn((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  return (
    <LabShell title="Chart & Indicator Lab" intro="Pick a simulated instrument and a market regime, switch indicators on and off, and draw your own levels. The panel explains what each indicator is saying right now in plain English.">
      <div className="card">
        <div className="toolbar">
          <div className="field">
            <label htmlFor="inst">Instrument</label>
            <select id="inst" value={inst} onChange={(e) => setInst(e.target.value)}>
              {INSTRUMENTS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="scen">Market regime</label>
            <select id="scen" value={scen} onChange={(e) => setScen(e.target.value)}>
              {SCENARIOS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>New random path ↻</button>
          <button type="button" className={`btn ${lineMode ? 'primary' : ''}`} onClick={() => setLineMode((v) => !v)}>{lineMode ? 'Line chart' : 'Candles'}</button>
          <button type="button" className={`btn ${drawMode ? 'primary' : ''}`} onClick={() => setDrawMode((v) => !v)} aria-pressed={drawMode}>{drawMode ? 'Click chart to draw a level' : 'Draw levels'}</button>
          {lines.length > 0 && <button type="button" className="btn ghost" onClick={() => setLines([])}>Clear my levels</button>}
        </div>
        <p className="muted" style={{ fontSize: '0.85rem' }}>{instrument.blurb} · {scenario.blurb}</p>
        <CandleChart
          candles={candles}
          overlays={st.overlays}
          bands={st.bands}
          panels={st.panels}
          hlines={[...st.hlines, ...userLines]}
          height={380}
          initialCount={180}
          lineMode={lineMode}
          onPick={drawMode ? (_i, price) => setLines((l) => [...l, price].slice(-12)) : undefined}
        />
        <div className="chips">
          {STUDIES.map((s) => (
            <button key={s.id} type="button" className={`chip ${on.includes(s.id) ? 'on' : ''}`} aria-pressed={on.includes(s.id)} onClick={() => toggle(s.id)}>{s.name}</button>
          ))}
        </div>
        <p className="muted" style={{ fontSize: '0.8rem' }}>Tip: drag to scroll, use the + and − buttons (or Ctrl + scroll) to zoom, hover for values.</p>
      </div>
      <div className="grid2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>What the chart says on the last bar</h3>
          <ul>{info.map((x) => <li key={x.k}><strong>{x.k}:</strong> {x.v}</li>)}</ul>
          <p className="muted" style={{ fontSize: '0.85rem', margin: 0 }}>This is a description of a simulated chart, not a forecast.</p>
        </div>
        <div className="card">
          <h3>Indicators you have switched on</h3>
          {on.length ? (
            <ul>{STUDIES.filter((s) => on.includes(s.id)).map((s) => <li key={s.id}><strong>{s.name}</strong>: {s.what} <span className="muted">{s.howToRead}</span></li>)}</ul>
          ) : <p className="muted">Switch on an indicator to see how to read it.</p>}
        </div>
      </div>
    </LabShell>
  );
}
