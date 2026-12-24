import { useMemo, useState } from 'react';
import CandleChart from '../CandleChart';
import { PATTERNS, quickSeries, shapedSeries, type Candle } from '../../lib/market';
import { buildStudies, STUDIES, type StudyId } from '../../lib/studies';
import { Slider, Stat, WidgetFrame } from '../ui';
import { rupees, num } from '../../lib/format';
import { mulberry32 } from '../../lib/rng';

function candleName(o: number, h: number, l: number, c: number): { name: string; meaning: string } {
  const range = h - l || 1;
  const body = Math.abs(c - o);
  const upper = h - Math.max(o, c);
  const lower = Math.min(o, c) - l;
  if (body / range < 0.1) {
    if (lower / range > 0.6) return { name: 'Dragonfly doji', meaning: 'Sellers pushed price far down but buyers brought it all the way back. A possible bottom if it appears after a fall.' };
    if (upper / range > 0.6) return { name: 'Gravestone doji', meaning: 'Buyers pushed up but sellers slammed it back. A possible top after a rise.' };
    return { name: 'Doji', meaning: 'Open and close almost equal: indecision. Buyers and sellers fought to a draw.' };
  }
  if (body / range > 0.9) return c > o ? { name: 'Bullish marubozu', meaning: 'Buyers controlled the whole session with no wicks. Strong conviction.' } : { name: 'Bearish marubozu', meaning: 'Sellers controlled the whole session. Strong selling pressure.' };
  if (lower >= body * 2 && upper < body * 0.5) return c > o ? { name: 'Hammer', meaning: 'A long lower wick: sellers were rejected. After a downtrend it can signal a reversal up.' } : { name: 'Hanging man / hammer', meaning: 'Long lower wick with a small red body. Same shape as a hammer; after a rise it is a warning sign.' };
  if (upper >= body * 2 && lower < body * 0.5) return { name: c < o ? 'Shooting star' : 'Inverted hammer', meaning: 'A long upper wick: buyers were rejected at higher prices. After a rally it warns of a top.' };
  if (body / range < 0.35) return { name: 'Spinning top', meaning: 'Small body with wicks on both sides: neither side won.' };
  return c > o ? { name: 'Green (bullish) candle', meaning: 'Closed higher than it opened. Buyers won the session.' } : { name: 'Red (bearish) candle', meaning: 'Closed lower than it opened. Sellers won the session.' };
}

export function CandleWidget() {
  const [o, setO] = useState(100);
  const [h, setH] = useState(112);
  const [l, setL] = useState(96);
  const [c, setC] = useState(108);
  const hi = Math.max(h, o, c);
  const lo = Math.min(l, o, c);
  const info = candleName(o, hi, lo, c);
  const y = (p: number) => 20 + ((130 - p) / 60) * 220;
  const up = c >= o;
  return (
    <WidgetFrame title="Build a candle" note="Each candle compresses one period (a minute, a day, a week) into four numbers: open, high, low and close.">
      <div className="candle-lab">
        <svg viewBox="0 0 220 260" className="candle-svg" role="img" aria-label={`Candle: ${info.name}`}>
          <line x1="110" x2="110" y1={y(hi)} y2={y(lo)} stroke={up ? 'var(--up)' : 'var(--down)'} strokeWidth="4" />
          <rect x="80" width="60" y={y(Math.max(o, c))} height={Math.max(2, y(Math.min(o, c)) - y(Math.max(o, c)))} fill={up ? 'var(--up)' : 'var(--down)'} rx="3" />
          <text x="150" y={y(hi) + 4} className="axis">High {hi}</text>
          <text x="150" y={y(lo) + 4} className="axis">Low {lo}</text>
          <text x="4" y={y(o) + 4} className="axis">Open {o}</text>
          <text x="4" y={y(c) + 4} className="axis">Close {c}</text>
        </svg>
        <div>
          <Slider label="Open" value={o} min={70} max={130} onChange={setO} />
          <Slider label="High" value={h} min={70} max={130} onChange={setH} />
          <Slider label="Low" value={l} min={70} max={130} onChange={setL} />
          <Slider label="Close" value={c} min={70} max={130} onChange={setC} />
          <div className="candle-name">
            <strong>{info.name}</strong>
            <p>{info.meaning}</p>
          </div>
          <div className="chips">
            <button className="chip" type="button" onClick={() => { setO(100); setH(101); setL(80); setC(100.5 as number); }}>Hammer</button>
            <button className="chip" type="button" onClick={() => { setO(100); setH(120); setL(99); setC(99.5 as number); }}>Shooting star</button>
            <button className="chip" type="button" onClick={() => { setO(100); setH(108); setL(92); setC(100); }}>Doji</button>
            <button className="chip" type="button" onClick={() => { setO(85); setH(120); setL(85); setC(120); }}>Marubozu</button>
          </div>
        </div>
      </div>
    </WidgetFrame>
  );
}

function presetSeries(preset: string, seed: number): Candle[] {
  const pat = PATTERNS.find((p) => p.id === preset);
  if (pat) return shapedSeries(pat.points, seed, 120);
  if (preset === 'trend' || preset === 'steady') return quickSeries(seed, 220, 1000, 0.015, 0.002);
  if (preset === 'down') return quickSeries(seed, 220, 1000, 0.016, -0.0018);
  if (preset === 'range') return shapedSeries(PATTERNS[2].points, seed, 200, 1000, 0.2, 0.008);
  return quickSeries(seed, 260, 1000, 0.018, 0.0006);
}

export function ChartDemoWidget(props: { preset?: string; studies?: string[]; seed?: number; title?: string; note?: string; toggles?: boolean }) {
  const [seed, setSeed] = useState(props.seed ?? 3);
  const candles = useMemo(() => presetSeries(props.preset ?? 'random', seed), [props.preset, seed]);
  const initial = (props.studies ?? []).filter((s): s is StudyId => STUDIES.some((x) => x.id === s));
  const [on, setOn] = useState<StudyId[]>(initial);
  const st = useMemo(() => buildStudies(candles, on), [candles, on]);
  const toggleable = props.toggles === false ? [] : initial.length ? STUDIES.filter((s) => initial.includes(s.id)) : [];
  return (
    <WidgetFrame title={props.title ?? 'Live chart'} note={props.note ?? 'Simulated prices. Hover or tap for values; drag to scroll; Ctrl + wheel to zoom.'}>
      <CandleChart candles={candles} overlays={st.overlays} bands={st.bands} panels={st.panels} hlines={st.hlines} height={260} initialCount={Math.min(160, candles.length)} />
      <div className="chips">
        {toggleable.map((s) => (
          <button key={s.id} type="button" className={`chip ${on.includes(s.id) ? 'on' : ''}`} aria-pressed={on.includes(s.id)} onClick={() => setOn((o) => (o.includes(s.id) ? o.filter((x) => x !== s.id) : [...o, s.id]))}>
            {s.name}
          </button>
        ))}
        <button type="button" className="chip" onClick={() => setSeed((s) => s + 1)}>New chart ↻</button>
      </div>
      {toggleable.length > 0 && (
        <ul className="study-notes">
          {toggleable.filter((s) => on.includes(s.id)).map((s) => (
            <li key={s.id}><strong>{s.name}:</strong> {s.howToRead}</li>
          ))}
        </ul>
      )}
    </WidgetFrame>
  );
}

export function PatternGalleryWidget(props: { ids?: string[] }) {
  const list = props.ids?.length ? PATTERNS.filter((p) => props.ids!.includes(p.id)) : PATTERNS;
  const [pick, setPick] = useState(list[0]?.id ?? 'uptrend');
  const [seed, setSeed] = useState(5);
  const pat = PATTERNS.find((p) => p.id === pick) ?? PATTERNS[0];
  const candles = useMemo(() => shapedSeries(pat.points, seed, 110), [pat, seed]);
  return (
    <WidgetFrame title="Pattern gallery" note="Real charts are messier than textbook drawings. Press 'Another example' to see how the same pattern varies.">
      <div className="chips">
        {list.map((p) => (
          <button key={p.id} type="button" className={`chip ${pick === p.id ? 'on' : ''}`} onClick={() => setPick(p.id)}>{p.name}</button>
        ))}
      </div>
      <CandleChart candles={candles} height={220} volume={false} interactive={false} initialCount={110} rightPad={1} />
      <p><strong>{pat.name}:</strong> {pat.meaning}</p>
      <button className="btn" type="button" onClick={() => setSeed((s) => s + 1)}>Another example</button>
    </WidgetFrame>
  );
}

interface Level { price: number; qty: number }

function makeBook(mid: number, seed: number): { bids: Level[]; asks: Level[] } {
  const r = mulberry32(seed);
  const tick = 0.05;
  const bids: Level[] = [];
  const asks: Level[] = [];
  for (let i = 0; i < 10; i++) {
    bids.push({ price: +(mid - tick * (i + 1)).toFixed(2), qty: Math.round(50 + r() * 400 * (1 + i * 0.3)) });
    asks.push({ price: +(mid + tick * (i + 1)).toFixed(2), qty: Math.round(50 + r() * 400 * (1 + i * 0.3)) });
  }
  return { bids, asks };
}

export function OrderBookWidget() {
  const [seed, setSeed] = useState(1);
  const [qty, setQty] = useState(500);
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const book = useMemo(() => makeBook(250, seed), [seed]);
  const levels = side === 'buy' ? book.asks : book.bids;
  let left = qty;
  let cost = 0;
  const fills: { price: number; qty: number }[] = [];
  for (const lv of levels) {
    if (left <= 0) break;
    const q = Math.min(left, lv.qty);
    fills.push({ price: lv.price, qty: q });
    cost += q * lv.price;
    left -= q;
  }
  const filled = qty - left;
  const avg = filled ? cost / filled : 0;
  const best = levels[0].price;
  const slip = filled ? (Math.abs(avg - best) / best) * 100 : 0;
  const maxQ = Math.max(...book.bids.map((b) => b.qty), ...book.asks.map((a) => a.qty));
  return (
    <WidgetFrame title="Walk the order book" note="A market order takes whatever is on the other side, level by level. Big orders in thin stocks pay more. A limit order sets the worst price you accept.">
      <div className="ob">
        <div className="ob-col">
          <div className="ob-h">Bids (buyers)</div>
          {book.bids.map((b) => (
            <div className={`ob-row bid ${side === 'sell' && fills.some((f) => f.price === b.price) ? 'hit' : ''}`} key={b.price}>
              <span className="ob-bar" style={{ width: `${(b.qty / maxQ) * 100}%` }} />
              <span>{b.qty}</span>
              <span>₹{b.price.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="ob-col">
          <div className="ob-h">Asks (sellers)</div>
          {book.asks.map((a) => (
            <div className={`ob-row ask ${side === 'buy' && fills.some((f) => f.price === a.price) ? 'hit' : ''}`} key={a.price}>
              <span className="ob-bar" style={{ width: `${(a.qty / maxQ) * 100}%` }} />
              <span>₹{a.price.toFixed(2)}</span>
              <span>{a.qty}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="grid2">
        <Slider label="Market order size (shares)" value={qty} min={10} max={4000} step={10} onChange={setQty} />
        <div className="segmented">
          <button type="button" className={side === 'buy' ? 'on' : ''} onClick={() => setSide('buy')}>Market buy</button>
          <button type="button" className={side === 'sell' ? 'on' : ''} onClick={() => setSide('sell')}>Market sell</button>
        </div>
      </div>
      <div className="stats">
        <Stat label="Spread" value={`₹${(book.asks[0].price - book.bids[0].price).toFixed(2)}`} />
        <Stat label="Best price" value={`₹${best.toFixed(2)}`} />
        <Stat label="Your average fill" value={`₹${num(avg)}`} tone={slip > 0.2 ? 'down' : 'accent'} />
        <Stat label="Slippage" value={`${slip.toFixed(3)}%`} sub={filled < qty ? `only ${filled} filled; book ran out` : `${fills.length} price levels used`} tone={slip > 0.2 ? 'down' : undefined} />
        <Stat label="Order value" value={rupees(cost)} />
      </div>
      <button className="btn" type="button" onClick={() => setSeed((s) => s + 1)}>New order book</button>
    </WidgetFrame>
  );
}
