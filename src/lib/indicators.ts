import type { Candle } from './market';

export type Series = (number | null)[];

export function closes(c: Candle[]): number[] {
  return c.map((x) => x.c);
}

export function sma(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function ema(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (values.length < period) return out;
  const k = 2 / (period + 1);
  let prev = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** Wilder's RSI. */
export function rsi(values: number[], period = 14): Series {
  const out: Series = new Array(values.length).fill(null);
  if (values.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  gain /= period;
  loss /= period;
  out[period] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    gain = (gain * (period - 1) + Math.max(d, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-d, 0)) / period;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

export function macd(values: number[], fast = 12, slow = 26, signal = 9): { macd: Series; signal: Series; hist: Series } {
  const f = ema(values, fast);
  const s = ema(values, slow);
  const line: Series = values.map((_, i) => (f[i] != null && s[i] != null ? (f[i] as number) - (s[i] as number) : null));
  const firstIdx = line.findIndex((x) => x != null);
  const sig: Series = new Array(values.length).fill(null);
  if (firstIdx >= 0) {
    const compact = line.slice(firstIdx) as number[];
    const e = ema(compact, signal);
    e.forEach((v, j) => (sig[firstIdx + j] = v));
  }
  const hist: Series = line.map((v, i) => (v != null && sig[i] != null ? v - (sig[i] as number) : null));
  return { macd: line, signal: sig, hist };
}

export function bollinger(values: number[], period = 20, mult = 2): { mid: Series; upper: Series; lower: Series } {
  const mid = sma(values, period);
  const upper: Series = new Array(values.length).fill(null);
  const lower: Series = new Array(values.length).fill(null);
  for (let i = period - 1; i < values.length; i++) {
    const m = mid[i] as number;
    let v = 0;
    for (let j = i - period + 1; j <= i; j++) v += (values[j] - m) ** 2;
    const sd = Math.sqrt(v / period);
    upper[i] = m + mult * sd;
    lower[i] = m - mult * sd;
  }
  return { mid, upper, lower };
}

/** Average True Range (Wilder). */
export function atr(c: Candle[], period = 14): Series {
  const out: Series = new Array(c.length).fill(null);
  if (c.length <= period) return out;
  const tr = c.map((x, i) => (i === 0 ? x.h - x.l : Math.max(x.h - x.l, Math.abs(x.h - c[i - 1].c), Math.abs(x.l - c[i - 1].c))));
  let prev = tr.slice(1, period + 1).reduce((a, b) => a + b, 0) / period;
  out[period] = prev;
  for (let i = period + 1; i < c.length; i++) {
    prev = (prev * (period - 1) + tr[i]) / period;
    out[i] = prev;
  }
  return out;
}

/** Rolling VWAP over a window of bars (anchored sessions don't exist in daily sims). */
export function vwap(c: Candle[], window = 20): Series {
  const out: Series = new Array(c.length).fill(null);
  for (let i = window - 1; i < c.length; i++) {
    let pv = 0;
    let vol = 0;
    for (let j = i - window + 1; j <= i; j++) {
      const tp = (c[j].h + c[j].l + c[j].c) / 3;
      pv += tp * c[j].v;
      vol += c[j].v;
    }
    out[i] = vol ? pv / vol : null;
  }
  return out;
}

export function donchian(c: Candle[], period = 20): { upper: Series; lower: Series } {
  const upper: Series = new Array(c.length).fill(null);
  const lower: Series = new Array(c.length).fill(null);
  for (let i = period - 1; i < c.length; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      hi = Math.max(hi, c[j].h);
      lo = Math.min(lo, c[j].l);
    }
    upper[i] = hi;
    lower[i] = lo;
  }
  return { upper, lower };
}

/** Stochastic %K and %D. */
export function stochastic(c: Candle[], period = 14, smooth = 3): { k: Series; d: Series } {
  const k: Series = new Array(c.length).fill(null);
  for (let i = period - 1; i < c.length; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      hi = Math.max(hi, c[j].h);
      lo = Math.min(lo, c[j].l);
    }
    k[i] = hi === lo ? 50 : ((c[i].c - lo) / (hi - lo)) * 100;
  }
  const first = k.findIndex((x) => x != null);
  const d: Series = new Array(c.length).fill(null);
  if (first >= 0) {
    const s = sma(k.slice(first) as number[], smooth);
    s.forEach((v, j) => (d[first + j] = v));
  }
  return { k, d };
}

/** Supertrend: a trailing ATR band that flips with the trend. */
export function supertrend(c: Candle[], period = 10, mult = 3): { line: Series; up: boolean[] } {
  const a = atr(c, period);
  const line: Series = new Array(c.length).fill(null);
  const up: boolean[] = new Array(c.length).fill(true);
  let fu = 0;
  let fl = 0;
  let trendUp = true;
  for (let i = 0; i < c.length; i++) {
    const av = a[i];
    if (av == null) continue;
    const mid = (c[i].h + c[i].l) / 2;
    const bu = mid + mult * av;
    const bl = mid - mult * av;
    if (line[i - 1] == null) {
      fu = bu;
      fl = bl;
    } else {
      fu = bu < fu || c[i - 1].c > fu ? bu : fu;
      fl = bl > fl || c[i - 1].c < fl ? bl : fl;
    }
    if (trendUp && c[i].c < fl) trendUp = false;
    else if (!trendUp && c[i].c > fu) trendUp = true;
    line[i] = trendUp ? fl : fu;
    up[i] = trendUp;
  }
  return { line, up };
}

export function obv(c: Candle[]): Series {
  const out: Series = new Array(c.length).fill(null);
  let v = 0;
  for (let i = 0; i < c.length; i++) {
    if (i > 0) v += c[i].c > c[i - 1].c ? c[i].v : c[i].c < c[i - 1].c ? -c[i].v : 0;
    out[i] = v;
  }
  return out;
}

/** Recent swing highs and lows, used to suggest support and resistance. */
export function swings(c: Candle[], span = 5): { highs: number[]; lows: number[] } {
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = span; i < c.length - span; i++) {
    let isH = true;
    let isL = true;
    for (let j = i - span; j <= i + span; j++) {
      if (c[j].h > c[i].h) isH = false;
      if (c[j].l < c[i].l) isL = false;
    }
    if (isH) highs.push(i);
    if (isL) lows.push(i);
  }
  return { highs, lows };
}
