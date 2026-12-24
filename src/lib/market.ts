import { gauss, mulberry32 } from './rng';

export interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface Instrument {
  id: string;
  name: string;
  kind: 'index' | 'stock' | 'crypto';
  start: number;
  /** Daily volatility (fraction, e.g. 0.012 = 1.2%). */
  vol: number;
  /** Daily drift (fraction). */
  drift: number;
  tick: number;
  baseVolume: number;
  blurb: string;
}

// Every instrument is fictional and every price is simulated. None of this is
// real market data, which keeps the labs on the education side of SEBI's rules.
export const INSTRUMENTS: Instrument[] = [
  { id: 'SIMIDX', name: 'SIM Index 50', kind: 'index', start: 22000, vol: 0.011, drift: 0.0004, tick: 0.05, baseVolume: 2_000_000, blurb: 'A calm, broad index. Behaves like a large-cap basket.' },
  { id: 'SIMBNK', name: 'SIM Bank Index', kind: 'index', start: 48000, vol: 0.014, drift: 0.0003, tick: 0.05, baseVolume: 1_500_000, blurb: 'Faster than the main index, with sharper swings.' },
  { id: 'AROHAN', name: 'Arohan Motors (simulated)', kind: 'stock', start: 940, vol: 0.021, drift: 0.0005, tick: 0.05, baseVolume: 900_000, blurb: 'A made-up mid-cap stock with strong trends.' },
  { id: 'NEELGIRI', name: 'Neelgiri Pharma (simulated)', kind: 'stock', start: 1580, vol: 0.017, drift: 0.0002, tick: 0.05, baseVolume: 500_000, blurb: 'A made-up defensive stock that likes ranges.' },
  { id: 'SIMBTC', name: 'SIM Bitcoin (₹)', kind: 'crypto', start: 5_500_000, vol: 0.034, drift: 0.0008, tick: 1, baseVolume: 1200, blurb: 'Crypto-style volatility: huge moves both ways.' },
  { id: 'SIMETH', name: 'SIM Ether (₹)', kind: 'crypto', start: 260_000, vol: 0.042, drift: 0.0006, tick: 1, baseVolume: 9000, blurb: 'Even wilder than SIM Bitcoin.' },
];

export type Regime = 'bull' | 'bear' | 'range' | 'volatile' | 'crash' | 'recovery' | 'bubble';

export interface Scenario {
  id: string;
  name: string;
  blurb: string;
  /** Sequence of regimes and how many bars each lasts. */
  path: [Regime, number][];
}

export const SCENARIOS: Scenario[] = [
  { id: 'mixed', name: 'Mixed market', blurb: 'Trends, ranges and a scare. The most realistic mix.', path: [['range', 60], ['bull', 90], ['volatile', 40], ['bear', 50], ['range', 50], ['bull', 70]] },
  { id: 'steady-bull', name: 'Steady bull run', blurb: 'A long uptrend with healthy pullbacks.', path: [['bull', 120], ['range', 30], ['bull', 110], ['volatile', 30], ['bull', 60]] },
  { id: 'crash-recovery', name: 'Crash and recovery', blurb: 'A sudden panic crash, then a slow climb back (a pandemic-style shock).', path: [['bull', 80], ['crash', 25], ['volatile', 30], ['recovery', 120], ['bull', 60]] },
  { id: 'choppy', name: 'Choppy sideways', blurb: 'No trend for months. Trend-followers suffer here.', path: [['range', 120], ['volatile', 40], ['range', 140]] },
  { id: 'bubble', name: 'Bubble and bust', blurb: 'Euphoria, a blow-off top, then a long bear market (crypto-cycle style).', path: [['range', 50], ['bull', 60], ['bubble', 50], ['crash', 30], ['bear', 90], ['range', 40]] },
  { id: 'bear', name: 'Grinding bear market', blurb: 'Lower highs and lower lows with sharp relief rallies.', path: [['range', 40], ['bear', 120], ['volatile', 30], ['bear', 80], ['range', 30]] },
];

const REGIME: Record<Regime, { drift: number; volMul: number }> = {
  bull: { drift: 0.0018, volMul: 0.85 },
  bear: { drift: -0.0016, volMul: 1.1 },
  range: { drift: 0, volMul: 0.75 },
  volatile: { drift: 0, volMul: 1.8 },
  crash: { drift: -0.014, volMul: 2.6 },
  recovery: { drift: 0.0028, volMul: 1.2 },
  bubble: { drift: 0.0065, volMul: 1.6 },
};

function roundTick(p: number, tick: number): number {
  return Math.max(tick, Math.round(p / tick) * tick);
}

/** One bar built from several intraday steps, so wicks look natural. */
function makeBar(prev: number, drift: number, vol: number, rand: () => number, tick: number, baseVolume: number): Candle {
  const steps = 6;
  let p = prev;
  const o = prev * (1 + gauss(rand) * vol * 0.15);
  p = o;
  let h = o;
  let l = o;
  for (let s = 0; s < steps; s++) {
    p = p * (1 + drift / steps + (gauss(rand) * vol) / Math.sqrt(steps));
    h = Math.max(h, p);
    l = Math.min(l, p);
  }
  const c = p;
  // Wick extensions
  h = h * (1 + Math.abs(gauss(rand)) * vol * 0.25);
  l = l * (1 - Math.abs(gauss(rand)) * vol * 0.25);
  const move = Math.abs(c - o) / prev / vol;
  const v = baseVolume * (0.6 + 0.4 * rand()) * (1 + move * 0.8);
  return { o: roundTick(o, tick), h: roundTick(h, tick), l: roundTick(l, tick), c: roundTick(c, tick), v: Math.round(v) };
}

export function generateSeries(inst: Instrument, scenario: Scenario, seed: number): Candle[] {
  const rand = mulberry32(seed);
  const out: Candle[] = [];
  let price = inst.start;
  // Mean-reversion anchor used inside ranges
  for (const [regime, bars] of scenario.path) {
    const cfg = REGIME[regime];
    const anchor = price;
    for (let i = 0; i < bars; i++) {
      let drift = inst.drift + cfg.drift * (inst.vol / 0.015);
      if (regime === 'range') drift += ((anchor - price) / anchor) * 0.08;
      const bar = makeBar(price, drift, inst.vol * cfg.volMul, rand, inst.tick, inst.baseVolume);
      // keep OHLC consistent
      bar.h = Math.max(bar.h, bar.o, bar.c);
      bar.l = Math.min(bar.l, bar.o, bar.c);
      out.push(bar);
      price = bar.c;
    }
  }
  return out;
}

/** Simple random-walk series used by small lesson widgets. */
export function quickSeries(seed: number, n = 160, start = 1000, vol = 0.018, drift = 0.0006): Candle[] {
  const rand = mulberry32(seed);
  const out: Candle[] = [];
  let price = start;
  for (let i = 0; i < n; i++) {
    const bar = makeBar(price, drift, vol, rand, 0.05, 100_000);
    bar.h = Math.max(bar.h, bar.o, bar.c);
    bar.l = Math.min(bar.l, bar.o, bar.c);
    out.push(bar);
    price = bar.c;
  }
  return out;
}

/**
 * Build a series that follows a hand-drawn shape (keypoints in 0..1 price space)
 * with noise. Used for pattern lessons and the pattern trainer.
 */
export function shapedSeries(points: [number, number][], seed: number, n = 120, start = 1000, amp = 0.25, noise = 0.006): Candle[] {
  const rand = mulberry32(seed);
  const target = (x: number) => {
    for (let k = 0; k < points.length - 1; k++) {
      const [x0, y0] = points[k];
      const [x1, y1] = points[k + 1];
      if (x >= x0 && x <= x1) {
        const t = (x - x0) / (x1 - x0 || 1);
        const s = t * t * (3 - 2 * t);
        return y0 + (y1 - y0) * s;
      }
    }
    return points[points.length - 1][1];
  };
  const out: Candle[] = [];
  let prev = start * (1 + (target(0) - 0.5) * amp);
  for (let i = 0; i < n; i++) {
    const want = start * (1 + (target(i / (n - 1)) - 0.5) * amp);
    const o = prev * (1 + gauss(rand) * noise * 0.4);
    const c = want * (1 + gauss(rand) * noise);
    const h = Math.max(o, c) * (1 + Math.abs(gauss(rand)) * noise * 0.7);
    const l = Math.min(o, c) * (1 - Math.abs(gauss(rand)) * noise * 0.7);
    const v = 100_000 * (0.6 + 0.4 * rand()) * (1 + (Math.abs(c - o) / o) * 60);
    out.push({ o, h, l, c, v: Math.round(v) });
    prev = c;
  }
  return out;
}

export const PATTERNS: { id: string; name: string; points: [number, number][]; meaning: string }[] = [
  { id: 'uptrend', name: 'Uptrend', points: [[0, 0.15], [0.2, 0.35], [0.3, 0.28], [0.5, 0.55], [0.6, 0.47], [0.8, 0.75], [0.88, 0.68], [1, 0.9]], meaning: 'Higher highs and higher lows. Buyers are in control.' },
  { id: 'downtrend', name: 'Downtrend', points: [[0, 0.88], [0.2, 0.65], [0.3, 0.72], [0.5, 0.45], [0.6, 0.53], [0.8, 0.27], [0.88, 0.34], [1, 0.12]], meaning: 'Lower highs and lower lows. Sellers are in control.' },
  { id: 'range', name: 'Range (sideways)', points: [[0, 0.5], [0.12, 0.72], [0.25, 0.3], [0.4, 0.7], [0.55, 0.31], [0.7, 0.71], [0.85, 0.3], [1, 0.55]], meaning: 'Price bounces between support and resistance with no trend.' },
  { id: 'double-top', name: 'Double top', points: [[0, 0.2], [0.3, 0.8], [0.45, 0.5], [0.62, 0.8], [0.8, 0.45], [1, 0.2]], meaning: 'Two failed attempts at the same high, then a break of the middle low. Often a bearish reversal.' },
  { id: 'double-bottom', name: 'Double bottom', points: [[0, 0.8], [0.3, 0.2], [0.45, 0.5], [0.62, 0.2], [0.8, 0.55], [1, 0.8]], meaning: 'Two tests of the same low, then a break of the middle high. Often a bullish reversal.' },
  { id: 'head-shoulders', name: 'Head and shoulders', points: [[0, 0.2], [0.18, 0.6], [0.3, 0.42], [0.48, 0.85], [0.62, 0.42], [0.76, 0.6], [0.88, 0.4], [1, 0.15]], meaning: 'A higher peak between two lower ones. A break of the neckline often starts a downtrend.' },
  { id: 'ascending-triangle', name: 'Ascending triangle', points: [[0, 0.2], [0.15, 0.7], [0.28, 0.35], [0.42, 0.7], [0.55, 0.48], [0.68, 0.7], [0.78, 0.58], [0.86, 0.7], [1, 0.95]], meaning: 'Flat resistance with rising lows. Buyers press harder each time; a breakout often follows.' },
  { id: 'bull-flag', name: 'Bull flag', points: [[0, 0.1], [0.35, 0.75], [0.45, 0.68], [0.55, 0.72], [0.65, 0.64], [0.75, 0.67], [1, 0.95]], meaning: 'A sharp rise (the pole), a gentle drift down (the flag), then continuation upward.' },
  { id: 'v-reversal', name: 'V-shaped reversal', points: [[0, 0.85], [0.45, 0.12], [0.55, 0.2], [1, 0.82]], meaning: 'A fast selloff followed by an equally fast recovery. Hard to trade in real time.' },
];
