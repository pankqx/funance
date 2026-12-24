import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CandleChart, { type HLine, type Marker } from '../components/CandleChart';
import { generateSeries, INSTRUMENTS, SCENARIOS, type Candle } from '../lib/market';
import { buildStudies, STUDIES, type StudyId } from '../lib/studies';
import { atr } from '../lib/indicators';
import { num, pct, rupees } from '../lib/format';
import { addJournal, addReplay, awardBadge, useApp } from '../lib/store';
import { checkProgressBadges } from '../lib/badges';
import { NumberField, Segmented, Slider, Stat } from '../components/ui';
import LabShell from './LabShell';

type Side = 'long' | 'short';

interface Position {
  side: Side;
  qty: number;
  entry: number;
  stop: number | null;
  target: number | null;
  entryIdx: number;
  riskRs: number;
  initialStop: number | null;
}

interface Pending {
  kind: 'enter' | 'exit';
  side?: Side;
  qty?: number;
  stop?: number | null;
  targetR?: number;
}

interface ClosedTrade {
  side: Side;
  entry: number;
  exit: number;
  qty: number;
  pnl: number;
  r: number | null;
  entryIdx: number;
  exitIdx: number;
  reason: 'manual' | 'stop' | 'target' | 'end';
  hadStop: boolean;
  widened: boolean;
  emotion: string;
}

const EMOTIONS = ['calm', 'confident', 'fearful', 'greedy', 'impatient', 'FOMO', 'revenge'];
const START_BARS = 80;

function newSeed() {
  return Math.floor(Math.random() * 1_000_000) + 1;
}

export default function ReplayLab() {
  const app = useApp();
  // setup
  const [inst, setInst] = useState(INSTRUMENTS[2].id);
  const [scenChoice, setScenChoice] = useState<'mystery' | string>('mystery');
  const [startCash, setStartCash] = useState(100000);
  const [riskPct, setRiskPct] = useState(1);
  const [costPct, setCostPct] = useState(0.05);
  const [length, setLength] = useState(150);
  const [studies, setStudies] = useState<StudyId[]>(['ema21', 'sma50', 'atr']);

  // session
  const [running, setRunning] = useState(false);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [scenName, setScenName] = useState('');
  const [idx, setIdx] = useState(START_BARS);
  const [cash, setCash] = useState(startCash);
  const [pos, setPos] = useState<Position | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [trades, setTrades] = useState<ClosedTrade[]>([]);
  const [equity, setEquity] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(600);
  const [msg, setMsg] = useState('');

  // order ticket
  const [side, setSide] = useState<Side>('long');
  const [useStop, setUseStop] = useState(true);
  const [stopPrice, setStopPrice] = useState(0);
  const [targetR, setTargetR] = useState(2);
  const [manualQty, setManualQty] = useState(false);
  const [qtyInput, setQtyInput] = useState(10);

  const endIdx = Math.min(candles.length, START_BARS + length);
  const visible = useMemo(() => candles.slice(0, idx), [candles, idx]);
  const last = visible[visible.length - 1];
  const atrNow = useMemo(() => {
    const a = atr(visible, 14);
    return a[a.length - 1] ?? (last ? last.c * 0.02 : 0);
  }, [visible, last]);

  const unreal = pos && last ? (pos.side === 'long' ? (last.c - pos.entry) * pos.qty : (pos.entry - last.c) * pos.qty) : 0;
  const eqNow = cash + unreal;

  // default stop follows the market when you are flat
  useEffect(() => {
    if (!last || pos) return;
    const d = 2 * atrNow;
    setStopPrice(+(side === 'long' ? last.c - d : last.c + d).toFixed(2));
  }, [last, atrNow, side, pos]);

  const start = () => {
    const instrument = INSTRUMENTS.find((i) => i.id === inst)!;
    const scenario = scenChoice === 'mystery' ? SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)] : SCENARIOS.find((s) => s.id === scenChoice)!;
    const c = generateSeries(instrument, scenario, newSeed());
    setCandles(c);
    setScenName(scenario.name);
    setIdx(START_BARS);
    setCash(startCash);
    setPos(null);
    setPending(null);
    setTrades([]);
    setEquity([startCash]);
    setFinished(false);
    setSaved(false);
    setRunning(true);
    setPlaying(false);
    setMsg('Session started. Study the chart, then place an order or step forward.');
  };

  const autoQty = (entryRef: number, stop: number | null) => {
    if (!stop || stop === entryRef) return 0;
    const perUnit = Math.abs(entryRef - stop);
    const byRisk = (eqNow * (riskPct / 100)) / perUnit;
    const byCash = eqNow / entryRef;
    const q = Math.min(byRisk, byCash);
    return INSTRUMENTS.find((i) => i.id === inst)?.kind === 'crypto' ? Math.floor(q * 1000) / 1000 : Math.floor(q);
  };

  const ticketQty = manualQty ? qtyInput : autoQty(last?.c ?? 0, useStop ? stopPrice : null);
  const stopWrongSide = useStop && last && (side === 'long' ? stopPrice >= last.c : stopPrice <= last.c);

  const closeTrade = useCallback((p: Position, price: number, at: number, reason: ClosedTrade['reason']) => {
    const gross = p.side === 'long' ? (price - p.entry) * p.qty : (p.entry - price) * p.qty;
    const cost = price * p.qty * (costPct / 100);
    const pnl = gross - cost;
    const r = p.riskRs > 0 ? pnl / p.riskRs : null;
    setCash((c) => c + pnl);
    setTrades((t) => [
      ...t,
      { side: p.side, entry: p.entry, exit: price, qty: p.qty, pnl, r, entryIdx: p.entryIdx, exitIdx: at, reason, hadStop: p.initialStop != null, widened: p.initialStop != null && p.stop != null && (p.side === 'long' ? p.stop < p.initialStop : p.stop > p.initialStop), emotion: 'calm' },
    ]);
    return pnl;
  }, [costPct]);

  const step = useCallback(() => {
    if (!running || finished) return;
    if (idx >= endIdx) {
      setFinished(true);
      setPlaying(false);
      return;
    }
    const bar = candles[idx];
    let p = pos;
    let note = '';
    // 1) pending orders fill at this bar's open
    if (pending) {
      if (pending.kind === 'exit' && p) {
        const pnl = closeTrade(p, bar.o, idx, 'manual');
        note = `Exited at the open, ${num(bar.o)} (${pnl >= 0 ? 'profit' : 'loss'} ${rupees(pnl)}).`;
        p = null;
      } else if (pending.kind === 'enter' && !p && pending.side && pending.qty) {
        const entry = bar.o;
        const cost = entry * pending.qty * (costPct / 100);
        setCash((c) => c - cost);
        const stop = pending.stop ?? null;
        const riskRs = stop ? Math.abs(entry - stop) * pending.qty + cost : 0;
        const target = stop && pending.targetR ? (pending.side === 'long' ? entry + Math.abs(entry - stop) * pending.targetR : entry - Math.abs(entry - stop) * pending.targetR) : null;
        p = { side: pending.side, qty: pending.qty, entry, stop, target, entryIdx: idx, riskRs, initialStop: stop };
        note = `${pending.side === 'long' ? 'Bought' : 'Shorted'} ${pending.qty} at the open, ${num(entry)}${Math.abs(entry - (candles[idx - 1]?.c ?? entry)) / entry > 0.01 ? ' (it gapped from the last close)' : ''}.`;
      }
      setPending(null);
    }
    // 2) stop / target inside the bar (stop checked first: conservative)
    if (p) {
      if (p.side === 'long') {
        if (p.stop != null && bar.l <= p.stop) {
          const fill = Math.min(p.stop, bar.o);
          const pnl = closeTrade(p, fill, idx, 'stop');
          note += ` Stop hit at ${num(fill)} (${rupees(pnl)}).`;
          p = null;
        } else if (p.target != null && bar.h >= p.target) {
          const fill = Math.max(p.target, bar.o);
          const pnl = closeTrade(p, fill, idx, 'target');
          note += ` Target reached at ${num(fill)} (${rupees(pnl)}).`;
          p = null;
        }
      } else {
        if (p.stop != null && bar.h >= p.stop) {
          const fill = Math.max(p.stop, bar.o);
          const pnl = closeTrade(p, fill, idx, 'stop');
          note += ` Stop hit at ${num(fill)} (${rupees(pnl)}).`;
          p = null;
        } else if (p.target != null && bar.l <= p.target) {
          const fill = Math.min(p.target, bar.o);
          const pnl = closeTrade(p, fill, idx, 'target');
          note += ` Target reached at ${num(fill)} (${rupees(pnl)}).`;
          p = null;
        }
      }
    }
    setPos(p);
    const next = idx + 1;
    setIdx(next);
    if (note) setMsg(note.trim());
    if (next >= endIdx) {
      setFinished(true);
      setPlaying(false);
    }
  }, [running, finished, idx, endIdx, candles, pos, pending, closeTrade, costPct]);

  // track equity after every step
  useEffect(() => {
    if (!running) return;
    setEquity((e) => (e.length === idx - START_BARS + 1 ? e : [...e, eqNow]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  // close any open position at the end
  useEffect(() => {
    if (finished && pos && last) {
      closeTrade(pos, last.c, idx - 1, 'end');
      setPos(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  // autoplay
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => stepRef.current(), speed);
    return () => clearInterval(t);
  }, [playing, speed]);

  // keyboard: N or → for next bar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'n' || e.key === 'N' || e.key === 'ArrowRight') {
        e.preventDefault();
        stepRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const placeOrder = () => {
    if (!last || pos || pending) return;
    if (stopWrongSide) {
      setMsg(`For a ${side} trade the stop must be ${side === 'long' ? 'below' : 'above'} the current price.`);
      return;
    }
    if (ticketQty <= 0) {
      setMsg(useStop ? 'Quantity is zero: your stop is too far for your risk budget, or your capital is too small.' : 'Set a quantity.');
      return;
    }
    setPending({ kind: 'enter', side, qty: ticketQty, stop: useStop ? stopPrice : null, targetR: useStop ? targetR : 0 });
    setMsg(`Order queued: ${side === 'long' ? 'buy' : 'short'} ${ticketQty} at the next bar's open${useStop ? `, stop ${num(stopPrice)}` : ', NO stop-loss'}. Press Next bar.`);
  };

  const moveStop = (v: number) => {
    if (!pos) return;
    setPos({ ...pos, stop: v });
  };

  // ---------- chart decorations ----------
  const st = useMemo(() => buildStudies(visible, studies), [visible, studies]);
  const markers: Marker[] = useMemo(() => {
    const m: Marker[] = [];
    for (const t of trades) {
      m.push({ i: t.entryIdx, price: t.side === 'long' ? candles[t.entryIdx].l : candles[t.entryIdx].h, kind: t.side === 'long' ? 'buy' : 'sell' });
      m.push({ i: t.exitIdx, price: t.side === 'long' ? candles[t.exitIdx]?.h ?? t.exit : candles[t.exitIdx]?.l ?? t.exit, kind: t.reason === 'stop' ? 'stop' : 'exit' });
    }
    if (pos) m.push({ i: pos.entryIdx, price: pos.side === 'long' ? candles[pos.entryIdx].l : candles[pos.entryIdx].h, kind: pos.side === 'long' ? 'buy' : 'sell' });
    return m;
  }, [trades, pos, candles]);
  const hl: HLine[] = [...st.hlines];
  if (pos) {
    hl.push({ price: pos.entry, color: '#e5e7eb', label: 'entry', dash: [1, 0] });
    if (pos.stop != null) hl.push({ price: pos.stop, color: '#ef4444', label: 'stop' });
    if (pos.target != null) hl.push({ price: pos.target, color: '#22c55e', label: 'target' });
  } else if (running && !finished && useStop && stopPrice) {
    hl.push({ price: stopPrice, color: '#f97316', label: 'planned stop' });
  }

  // ---------- report ----------
  const report = useMemo(() => {
    const wins = trades.filter((t) => t.pnl > 0);
    const rs = trades.map((t) => t.r).filter((r): r is number => r != null);
    let peak = equity[0] ?? startCash;
    let mdd = 0;
    for (const e of equity) {
      peak = Math.max(peak, e);
      mdd = Math.min(mdd, (e - peak) / peak);
    }
    const first = candles[START_BARS - 1]?.c ?? 1;
    const lastC = candles[Math.min(idx, candles.length) - 1]?.c ?? first;
    return {
      ret: ((cash - startCash) / startCash) * 100,
      bh: ((lastC - first) / first) * 100,
      winRate: trades.length ? (wins.length / trades.length) * 100 : 0,
      avgR: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0,
      bestR: rs.length ? Math.max(...rs) : 0,
      worstR: rs.length ? Math.min(...rs) : 0,
      mdd: mdd * 100,
      stopsPct: trades.length ? (trades.filter((t) => t.hadStop).length / trades.length) * 100 : 0,
      widened: trades.filter((t) => t.widened).length,
    };
  }, [trades, equity, cash, startCash, candles, idx]);

  const save = () => {
    if (saved) return;
    const instrument = INSTRUMENTS.find((i) => i.id === inst)!;
    addReplay({ instrument: instrument.name, scenario: scenName, startCash, endCash: cash, trades: trades.length, winRate: report.winRate, maxDrawdownPct: report.mdd });
    for (const t of trades) {
      addJournal({ instrument: instrument.name, side: t.side, entry: t.entry, exit: t.exit, qty: t.qty, pnl: t.pnl, setup: `Replay · ${scenName}`, emotion: t.emotion, followedPlan: t.hadStop && !t.widened, note: t.r != null ? `${t.r.toFixed(2)}R · exit by ${t.reason}` : `exit by ${t.reason}`, source: 'replay' });
    }
    awardBadge('first-replay');
    if (cash > startCash) awardBadge('green-replay');
    if (trades.length >= 3 && trades.every((t) => t.hadStop && !t.widened)) awardBadge('disciplined');
    checkProgressBadges();
    setSaved(true);
    setMsg('Saved to your journal and history.');
  };

  // ---------- setup screen ----------
  if (!running) {
    return (
      <LabShell title="Replay Trading Lab" intro="Trade a hidden simulated market one bar at a time. You only ever see the past; the future is revealed bar by bar, exactly like real trading. Orders fill at the next bar's open, stops can be jumped by gaps, and costs are charged.">
        <div className="card wizard" style={{ maxWidth: 820 }}>
          <div className="grid2">
            <div className="field">
              <label htmlFor="r-inst">Instrument</label>
              <select id="r-inst" value={inst} onChange={(e) => setInst(e.target.value)}>
                {INSTRUMENTS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="r-scen">Market</label>
              <select id="r-scen" value={scenChoice} onChange={(e) => setScenChoice(e.target.value)}>
                <option value="mystery">Mystery (revealed at the end)</option>
                {SCENARIOS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <NumberField label="Starting paper capital" value={startCash} onChange={setStartCash} min={10000} max={10000000} prefix="₹" />
            <Slider label="Risk per trade" value={riskPct} min={0.25} max={5} step={0.25} onChange={setRiskPct} format={(v) => `${v}%`} hint="Quantity is calculated from your stop and this risk" />
            <Slider label="All-in cost per side" value={costPct} min={0} max={0.3} step={0.01} onChange={setCostPct} format={(v) => `${v.toFixed(2)}%`} />
            <Slider label="Session length (bars)" value={length} min={40} max={260} step={10} onChange={setLength} />
          </div>
          {app.profile && <p className="muted" style={{ fontSize: '0.85rem' }}>Your plan suggests risking {app.profile.experience === 'none' || app.profile.experience === 'investor' ? '0.5%' : '1%'} per trade.</p>}
          <button className="btn primary big" type="button" onClick={start}>Start session →</button>
          <h3 style={{ marginTop: 22 }}>How it works</h3>
          <ol>
            <li>You see the first {START_BARS} bars. Study trend, levels and volatility.</li>
            <li>Choose long or short, place a stop (type it or click the chart), pick a target in R. Quantity sizes itself from your risk %.</li>
            <li>Press <span className="kbd">Next bar</span> (or <span className="kbd">N</span> / <span className="kbd">→</span>). Your order fills at the next open.</li>
            <li>Manage the trade: trail the stop closer, or exit. Moving a stop further away is allowed, but your report will flag it.</li>
            <li>At the end you get a report card and can save every trade to your journal.</li>
          </ol>
        </div>
      </LabShell>
    );
  }

  return (
    <LabShell
      title="Replay Trading Lab"
      intro={<>Bar {idx - START_BARS} of {endIdx - START_BARS}. {finished ? <strong>Session over. Market was: {scenName}.</strong> : 'The future is hidden.'}</>}
      right={<button className="btn ghost" type="button" onClick={() => { setRunning(false); setPlaying(false); }}>New session</button>}
    >
      <div className="lab-grid">
        <div className="card">
          <CandleChart candles={visible} overlays={st.overlays} bands={st.bands} panels={st.panels} hlines={hl} markers={markers} height={360} followEnd initialCount={110} rightPad={6} onPick={!finished ? (_i, price) => { if (pos) moveStop(+price.toFixed(2)); else { setUseStop(true); setStopPrice(+price.toFixed(2)); } } : undefined} />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn primary" type="button" onClick={step} disabled={finished}>Next bar ▸</button>
            <button className="btn" type="button" onClick={() => setPlaying((p) => !p)} disabled={finished}>{playing ? 'Pause ❚❚' : 'Auto-play ▶'}</button>
            <div style={{ minWidth: 180 }}><Slider label="Speed" value={1600 - speed} min={100} max={1500} step={100} onChange={(v) => setSpeed(1600 - v)} format={() => (speed < 400 ? 'fast' : speed < 900 ? 'medium' : 'slow')} /></div>
            {!finished && <button className="btn ghost" type="button" onClick={() => { setPlaying(false); setFinished(true); }}>End session</button>}
          </div>
          <div className="chips">
            {STUDIES.filter((s) => ['ema9', 'ema21', 'sma50', 'sma200', 'bb', 'supertrend', 'sr', 'rsi', 'macd', 'atr'].includes(s.id)).map((s) => (
              <button key={s.id} type="button" className={`chip ${studies.includes(s.id) ? 'on' : ''}`} onClick={() => setStudies((o) => (o.includes(s.id) ? o.filter((x) => x !== s.id) : [...o, s.id]))}>{s.name}</button>
            ))}
          </div>
          {msg && <div className="banner" role="status">{msg}</div>}
        </div>

        <div className="side">
          <div className="card">
            <div className="stats" style={{ margin: 0 }}>
              <Stat label="Equity" value={rupees(eqNow)} tone={eqNow >= startCash ? 'up' : 'down'} sub={pct(((eqNow - startCash) / startCash) * 100, 2)} />
              <Stat label="Last price" value={last ? num(last.c) : '—'} sub={`ATR ${num(atrNow)}`} />
            </div>
          </div>

          {!finished && (
            <div className="card">
              {pos ? (
                <>
                  <h3>Open {pos.side} position</h3>
                  <p className="muted" style={{ margin: 0 }}>{pos.qty} @ {num(pos.entry)} · P&L <span className={unreal >= 0 ? 'tag-up' : 'tag-down'}>{rupees(unreal)}</span>{pos.riskRs > 0 && <> · {(unreal / pos.riskRs).toFixed(2)}R</>}</p>
                  <NumberField label="Stop-loss (click chart to move)" value={pos.stop ?? 0} onChange={(v) => moveStop(v)} min={0} />
                  {pos.initialStop != null && pos.stop != null && (pos.side === 'long' ? pos.stop < pos.initialStop : pos.stop > pos.initialStop) && <p className="warn-text" style={{ fontSize: '0.85rem' }}>You moved your stop further away. This increases risk and will be flagged.</p>}
                  <div className="row" style={{ marginTop: 10 }}>
                    <button className="btn" type="button" onClick={() => pos && setPos({ ...pos, stop: pos.entry })}>Stop to breakeven</button>
                    <button className="btn down" type="button" disabled={!!pending} onClick={() => { setPending({ kind: 'exit' }); setMsg('Exit queued for the next bar\'s open.'); }}>Exit at next open</button>
                  </div>
                </>
              ) : (
                <>
                  <h3>Order ticket</h3>
                  <Segmented options={[{ value: 'long', label: 'Buy (long)' }, { value: 'short', label: 'Sell short' }]} value={side} onChange={setSide} />
                  <label className="row" style={{ marginTop: 10, fontSize: '0.9rem' }}>
                    <input type="checkbox" checked={useStop} onChange={(e) => setUseStop(e.target.checked)} /> Use a stop-loss (strongly recommended)
                  </label>
                  {useStop && (
                    <>
                      <NumberField label="Stop price (or click the chart)" value={stopPrice} onChange={setStopPrice} min={0} />
                      <div className="row" style={{ marginTop: 6 }}>
                        {[1, 1.5, 2, 3].map((m) => (
                          <button key={m} type="button" className="chip" onClick={() => last && setStopPrice(+(side === 'long' ? last.c - m * atrNow : last.c + m * atrNow).toFixed(2))}>{m} ATR</button>
                        ))}
                      </div>
                      <Slider label="Target" value={targetR} min={0} max={6} step={0.5} onChange={setTargetR} format={(v) => (v ? `${v}R` : 'none')} />
                    </>
                  )}
                  <label className="row" style={{ marginTop: 6, fontSize: '0.9rem' }}>
                    <input type="checkbox" checked={manualQty} onChange={(e) => setManualQty(e.target.checked)} /> Set quantity myself
                  </label>
                  {manualQty && <NumberField label="Quantity" value={qtyInput} onChange={setQtyInput} min={0} />}
                  <p className="muted" style={{ fontSize: '0.85rem' }}>
                    Qty <strong>{ticketQty}</strong> · value {rupees(ticketQty * (last?.c ?? 0))}
                    {useStop && last && !stopWrongSide && <> · risk ≈ {rupees(Math.abs(last.c - stopPrice) * ticketQty)} ({((Math.abs(last.c - stopPrice) * ticketQty) / eqNow * 100).toFixed(2)}%)</>}
                  </p>
                  {stopWrongSide && <p className="warn-text" style={{ fontSize: '0.85rem' }}>Stop is on the wrong side of the price.</p>}
                  <button className={`btn ${side === 'long' ? 'up' : 'down'}`} type="button" disabled={!!pending || ticketQty <= 0} onClick={placeOrder}>{pending ? 'Order queued…' : side === 'long' ? 'Place buy order' : 'Place short order'}</button>
                  {pending && <button className="btn ghost" type="button" onClick={() => { setPending(null); setMsg('Order cancelled.'); }}>Cancel</button>}
                </>
              )}
            </div>
          )}

          <div className="card">
            <h3>Trades ({trades.length})</h3>
            <div className="trade-log">
              {trades.length === 0 ? <p className="muted">No closed trades yet.</p> : (
                <table className="tbl">
                  <thead><tr><th>Side</th><th>P&L</th><th>R</th><th>Exit</th>{finished && !saved && <th>Feeling</th>}</tr></thead>
                  <tbody>
                    {trades.map((t, i) => (
                      <tr key={i}>
                        <td>{t.side}</td>
                        <td className={t.pnl >= 0 ? 'tag-up' : 'tag-down'}>{rupees(t.pnl)}</td>
                        <td className="num">{t.r != null ? t.r.toFixed(2) : '—'}</td>
                        <td>{t.reason}{!t.hadStop && ' ⚠'}</td>
                        {finished && !saved && (
                          <td>
                            <select aria-label="How did you feel on this trade?" value={t.emotion} onChange={(e) => setTrades((ts) => ts.map((x, j) => (j === i ? { ...x, emotion: e.target.value } : x)))}>
                              {EMOTIONS.map((em) => <option key={em}>{em}</option>)}
                            </select>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>

      {finished && (
        <div className="card" style={{ marginTop: 16 }}>
          <h2>Report card</h2>
          <p className="muted">The market was <strong>{scenName}</strong>.</p>
          <div className="stats">
            <Stat label="Your return" value={pct(report.ret, 2)} tone={report.ret >= 0 ? 'up' : 'down'} sub={rupees(cash - startCash)} />
            <Stat label="Buy & hold" value={pct(report.bh, 2)} sub="same bars, no trading" />
            <Stat label="Trades" value={trades.length} sub={`win rate ${report.winRate.toFixed(0)}%`} />
            <Stat label="Average R" value={report.avgR.toFixed(2)} tone={report.avgR >= 0 ? 'up' : 'down'} sub={`best ${report.bestR.toFixed(1)}R · worst ${report.worstR.toFixed(1)}R`} />
            <Stat label="Max drawdown" value={pct(report.mdd, 1)} tone={report.mdd < -10 ? 'down' : undefined} />
            <Stat label="Trades with a stop" value={`${report.stopsPct.toFixed(0)}%`} tone={report.stopsPct === 100 ? 'up' : 'down'} sub={report.widened ? `${report.widened} stop(s) widened` : 'no stops widened'} />
          </div>
          <h3>Coach's notes</h3>
          <ul>
            {trades.length === 0 && <li>No trades taken. Sitting out is a valid decision when nothing fits your plan, but practise taking at least a few planned trades.</li>}
            {report.stopsPct < 100 && trades.length > 0 && <li>Some trades had no stop-loss. In real markets, one of those can wipe out many wins.</li>}
            {report.widened > 0 && <li>You widened a stop {report.widened} time(s). This is the most common way planned small losses become big ones.</li>}
            {report.worstR < -1.5 && <li>Your worst trade lost {Math.abs(report.worstR).toFixed(1)}R, more than planned. Check for gaps, widened stops or missing stops.</li>}
            {report.avgR > 0 && <li>Positive average R: good. One session is luck-heavy; repeat 10+ sessions before trusting it.</li>}
            {report.avgR <= 0 && trades.length > 0 && <li>Negative average R this time. Look at your entries: were they on your plan, in the trend direction, with room to the target?</li>}
            {report.ret < report.bh && report.bh > 5 && <li>Buy and hold beat you in a rising market. Trend markets reward patience; too many exits can cost more than they save.</li>}
            {trades.length > 15 && <li>{trades.length} trades is a lot for {endIdx - START_BARS} bars. Overtrading raises costs and mistakes.</li>}
          </ul>
          {!saved ? (
            <button className="btn primary" type="button" onClick={save}>Save session and trades to my journal</button>
          ) : (
            <p className="banner ok">Saved. See it in your <Link to="/mindset">journal</Link>.</p>
          )}
          <button className="btn" type="button" style={{ marginLeft: 8 }} onClick={start}>Play another session</button>
        </div>
      )}
    </LabShell>
  );
}
