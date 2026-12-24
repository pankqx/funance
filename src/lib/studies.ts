import type { Candle } from './market';
import { atr, bollinger, closes, donchian, ema, macd, obv, rsi, sma, stochastic, supertrend, swings, vwap } from './indicators';
import type { Band, HLine, Overlay, Panel } from '../components/CandleChart';

export type StudyId = 'sma20' | 'sma50' | 'sma200' | 'ema9' | 'ema21' | 'bb' | 'vwap' | 'donchian' | 'supertrend' | 'rsi' | 'macd' | 'atr' | 'stoch' | 'obv' | 'sr';

export const STUDIES: { id: StudyId; name: string; kind: 'overlay' | 'panel'; what: string; howToRead: string }[] = [
  { id: 'sma20', name: 'SMA 20', kind: 'overlay', what: 'Simple average of the last 20 closes.', howToRead: 'Price above a rising average = short-term uptrend. A flat average = no trend.' },
  { id: 'sma50', name: 'SMA 50', kind: 'overlay', what: 'Average of the last 50 closes, a medium-term trend line.', howToRead: 'Many swing traders only buy when price is above a rising 50.' },
  { id: 'sma200', name: 'SMA 200', kind: 'overlay', what: 'The long-term trend line institutions watch.', howToRead: 'Above it, the long trend is up. A 50 crossing above the 200 is called a golden cross.' },
  { id: 'ema9', name: 'EMA 9', kind: 'overlay', what: 'Exponential average that weights recent bars more, so it reacts faster.', howToRead: 'Used for timing pullbacks in fast trends.' },
  { id: 'ema21', name: 'EMA 21', kind: 'overlay', what: 'A popular swing-trading average.', howToRead: 'In strong trends price often pulls back to the 21 EMA and bounces.' },
  { id: 'bb', name: 'Bollinger Bands', kind: 'overlay', what: '20-bar average with bands 2 standard deviations above and below.', howToRead: 'Bands squeeze before big moves. Touching a band is not a signal by itself; in trends price can walk the band.' },
  { id: 'vwap', name: 'VWAP (20 bars)', kind: 'overlay', what: 'Average price weighted by volume.', howToRead: 'Intraday traders treat price above VWAP as buyers in control. Here it is a rolling 20-bar version.' },
  { id: 'donchian', name: 'Donchian 20', kind: 'overlay', what: 'Highest high and lowest low of the last 20 bars.', howToRead: 'A close above the top line is a breakout; the classic turtle traders used it.' },
  { id: 'supertrend', name: 'Supertrend', kind: 'overlay', what: 'An ATR-based trailing line that flips sides with the trend.', howToRead: 'Green under price = uptrend; red above price = downtrend. Many Indian traders use it as a trailing stop.' },
  { id: 'sr', name: 'Auto support & resistance', kind: 'overlay', what: 'Recent swing highs and lows drawn as levels.', howToRead: 'Old highs often act as resistance; old lows as support. Once broken, roles can flip.' },
  { id: 'rsi', name: 'RSI 14', kind: 'panel', what: 'Momentum from 0 to 100 comparing recent gains to losses.', howToRead: 'Above 70 = stretched up, below 30 = stretched down. In strong trends RSI can stay above 70 for weeks.' },
  { id: 'macd', name: 'MACD (12, 26, 9)', kind: 'panel', what: 'Difference of two EMAs plus a signal line and histogram.', howToRead: 'MACD crossing above its signal = momentum turning up. Histogram shrinking = momentum fading.' },
  { id: 'atr', name: 'ATR 14', kind: 'panel', what: 'Average True Range: how much price moves in a typical bar.', howToRead: 'Not a direction signal. Use it to size stops: a stop 1.5 to 2 ATR away survives normal noise.' },
  { id: 'stoch', name: 'Stochastic (14, 3)', kind: 'panel', what: 'Where the close sits inside the recent high-low range.', howToRead: 'Above 80 = near the top of the range; below 20 = near the bottom. Best in ranges.' },
  { id: 'obv', name: 'On-Balance Volume', kind: 'panel', what: 'Running total that adds volume on up days and subtracts it on down days.', howToRead: 'Rising OBV while price is flat can hint that buyers are quietly accumulating.' },
];

export function buildStudies(c: Candle[], ids: StudyId[]): { overlays: Overlay[]; bands: Band[]; panels: Panel[]; hlines: HLine[] } {
  const cl = closes(c);
  const overlays: Overlay[] = [];
  const bands: Band[] = [];
  const panels: Panel[] = [];
  const hlines: HLine[] = [];
  const has = (id: StudyId) => ids.includes(id);
  if (has('sma20')) overlays.push({ values: sma(cl, 20), color: '#38bdf8', label: 'SMA20' });
  if (has('sma50')) overlays.push({ values: sma(cl, 50), color: '#f59e0b', label: 'SMA50' });
  if (has('sma200')) overlays.push({ values: sma(cl, 200), color: '#e879f9', label: 'SMA200', width: 2 });
  if (has('ema9')) overlays.push({ values: ema(cl, 9), color: '#a3e635', label: 'EMA9' });
  if (has('ema21')) overlays.push({ values: ema(cl, 21), color: '#fb7185', label: 'EMA21' });
  if (has('bb')) {
    const b = bollinger(cl);
    bands.push({ upper: b.upper, lower: b.lower, color: '#8b5cf6' });
    overlays.push({ values: b.upper, color: '#8b5cf6', label: 'BB up', width: 1 });
    overlays.push({ values: b.mid, color: '#8b5cf6', label: 'BB mid', width: 1, dash: [4, 3] });
    overlays.push({ values: b.lower, color: '#8b5cf6', label: 'BB low', width: 1 });
  }
  if (has('vwap')) overlays.push({ values: vwap(c), color: '#facc15', label: 'VWAP', dash: [2, 2] });
  if (has('donchian')) {
    const d = donchian(c);
    overlays.push({ values: d.upper, color: '#2dd4bf', label: 'DC high', width: 1 });
    overlays.push({ values: d.lower, color: '#2dd4bf', label: 'DC low', width: 1 });
  }
  if (has('supertrend')) {
    const s = supertrend(c);
    overlays.push({ values: s.line.map((v, i) => (s.up[i] ? v : null)), color: '#22c55e', label: 'ST up', width: 2 });
    overlays.push({ values: s.line.map((v, i) => (!s.up[i] ? v : null)), color: '#ef4444', label: 'ST down', width: 2 });
  }
  if (has('sr')) {
    const sw = swings(c, 6);
    const last = c[c.length - 1]?.c ?? 0;
    const highs = sw.highs.slice(-4).map((i) => c[i].h);
    const lows = sw.lows.slice(-4).map((i) => c[i].l);
    const levels = [...highs.map((p) => ({ p, r: true })), ...lows.map((p) => ({ p, r: false }))];
    // keep distinct levels
    const kept: number[] = [];
    for (const l of levels) {
      if (kept.some((k) => Math.abs(k - l.p) / l.p < 0.01)) continue;
      kept.push(l.p);
      hlines.push({ price: l.p, color: l.p > last ? '#f87171' : '#4ade80', label: l.p > last ? 'resistance' : 'support' });
    }
  }
  if (has('rsi')) panels.push({ label: 'RSI 14', range: [0, 100], levels: [30, 50, 70], lines: [{ values: rsi(cl), color: '#f59e0b', label: 'RSI' }] });
  if (has('macd')) {
    const m = macd(cl);
    panels.push({ label: 'MACD 12 26 9', hist: { values: m.hist, pos: '#22c55e', neg: '#ef4444' }, lines: [{ values: m.macd, color: '#38bdf8', label: 'MACD' }, { values: m.signal, color: '#f59e0b', label: 'Signal' }], levels: [0] });
  }
  if (has('atr')) panels.push({ label: 'ATR 14', lines: [{ values: atr(c), color: '#2dd4bf', label: 'ATR' }] });
  if (has('stoch')) {
    const s = stochastic(c);
    panels.push({ label: 'Stochastic 14 3', range: [0, 100], levels: [20, 80], lines: [{ values: s.k, color: '#38bdf8', label: '%K' }, { values: s.d, color: '#f59e0b', label: '%D' }] });
  }
  if (has('obv')) panels.push({ label: 'OBV', lines: [{ values: obv(c), color: '#a78bfa', label: 'OBV' }] });
  return { overlays, bands, panels, hlines };
}
