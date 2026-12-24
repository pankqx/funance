import type { Candle } from './market';
import { atr, bollinger, closes, donchian, ema, rsi, sma, supertrend } from './indicators';

export type StrategyId = 'ma-cross' | 'rsi-revert' | 'breakout' | 'bb-revert' | 'supertrend' | 'buy-hold';

export interface StrategyDef {
  id: StrategyId;
  name: string;
  family: 'trend' | 'mean-reversion' | 'benchmark';
  blurb: string;
  params: { key: string; label: string; min: number; max: number; step: number; def: number }[];
}

export const STRATEGIES: StrategyDef[] = [
  {
    id: 'ma-cross', name: 'Moving-average crossover', family: 'trend',
    blurb: 'Buy when the fast average crosses above the slow one; exit when it crosses back below. Rides big trends, gets chopped in ranges.',
    params: [
      { key: 'fast', label: 'Fast EMA', min: 3, max: 50, step: 1, def: 20 },
      { key: 'slow', label: 'Slow EMA', min: 10, max: 200, step: 1, def: 50 },
    ],
  },
  {
    id: 'breakout', name: 'Donchian breakout (turtle style)', family: 'trend',
    blurb: 'Buy a close above the highest high of N days; exit on a close below the lowest low of M days.',
    params: [
      { key: 'entry', label: 'Entry channel (days)', min: 5, max: 60, step: 1, def: 20 },
      { key: 'exit', label: 'Exit channel (days)', min: 3, max: 40, step: 1, def: 10 },
    ],
  },
  {
    id: 'supertrend', name: 'Supertrend follow', family: 'trend',
    blurb: 'Stay long while price holds above the Supertrend line, step aside when it flips down.',
    params: [
      { key: 'period', label: 'ATR period', min: 5, max: 30, step: 1, def: 10 },
      { key: 'mult', label: 'ATR multiple', min: 1, max: 5, step: 0.5, def: 3 },
    ],
  },
  {
    id: 'rsi-revert', name: 'RSI dip buying', family: 'mean-reversion',
    blurb: 'Buy when RSI falls below the oversold line while price is above its 200-day average; sell when RSI recovers.',
    params: [
      { key: 'period', label: 'RSI period', min: 2, max: 21, step: 1, def: 14 },
      { key: 'buy', label: 'Buy below', min: 5, max: 45, step: 1, def: 30 },
      { key: 'sell', label: 'Sell above', min: 50, max: 90, step: 1, def: 60 },
      { key: 'trend', label: 'Trend filter SMA (0 = off)', min: 0, max: 200, step: 10, def: 100 },
    ],
  },
  {
    id: 'bb-revert', name: 'Bollinger band bounce', family: 'mean-reversion',
    blurb: 'Buy a close below the lower band; sell at the middle band. Works in ranges, hurts in strong downtrends.',
    params: [
      { key: 'period', label: 'Band period', min: 10, max: 50, step: 1, def: 20 },
      { key: 'mult', label: 'Std-dev multiple', min: 1, max: 3, step: 0.1, def: 2 },
    ],
  },
  {
    id: 'buy-hold', name: 'Buy and hold', family: 'benchmark',
    blurb: 'Buy on day one and do nothing. Every strategy should be compared with this.',
    params: [],
  },
];

export interface BacktestOptions {
  capital: number;
  /** Cost per side as a fraction (brokerage + taxes + slippage), e.g. 0.001 = 0.1%. */
  costPct: number;
  /** Optional stop-loss in ATR multiples (0 = none). */
  stopAtr: number;
  /** Fraction of capital put into each trade (0..1). */
  allocation: number;
}

export interface Trade {
  entryIdx: number;
  exitIdx: number;
  entry: number;
  exit: number;
  qty: number;
  pnl: number;
  pnlPct: number;
  reason: 'signal' | 'stop' | 'end';
}

export interface BacktestResult {
  equity: number[];
  trades: Trade[];
  stats: {
    totalReturnPct: number;
    cagrPct: number;
    maxDrawdownPct: number;
    winRatePct: number;
    profitFactor: number;
    avgWinPct: number;
    avgLossPct: number;
    expectancyPct: number;
    trades: number;
    exposurePct: number;
    sharpe: number;
    costsPaid: number;
  };
}

/** Builds a boolean "want to be long" for each bar. Signals act on the NEXT bar's open (no look-ahead). */
function signals(c: Candle[], id: StrategyId, p: Record<string, number>): boolean[] {
  const cl = closes(c);
  const want: boolean[] = new Array(c.length).fill(false);
  switch (id) {
    case 'buy-hold':
      return want.map(() => true);
    case 'ma-cross': {
      const f = ema(cl, Math.round(p.fast));
      const s = ema(cl, Math.round(p.slow));
      for (let i = 0; i < c.length; i++) want[i] = f[i] != null && s[i] != null && (f[i] as number) > (s[i] as number);
      return want;
    }
    case 'breakout': {
      const en = donchian(c, Math.round(p.entry));
      const ex = donchian(c, Math.round(p.exit));
      let long = false;
      for (let i = 1; i < c.length; i++) {
        const up = en.upper[i - 1];
        const lo = ex.lower[i - 1];
        if (!long && up != null && c[i].c > up) long = true;
        else if (long && lo != null && c[i].c < lo) long = false;
        want[i] = long;
      }
      return want;
    }
    case 'supertrend': {
      const st = supertrend(c, Math.round(p.period), p.mult);
      for (let i = 0; i < c.length; i++) want[i] = st.line[i] != null && st.up[i];
      return want;
    }
    case 'rsi-revert': {
      const r = rsi(cl, Math.round(p.period));
      const t = p.trend > 0 ? sma(cl, Math.round(p.trend)) : null;
      let long = false;
      for (let i = 0; i < c.length; i++) {
        const rv = r[i];
        if (rv == null) continue;
        const trendOk = !t || (t[i] != null && cl[i] > (t[i] as number));
        if (!long && rv < p.buy && trendOk) long = true;
        else if (long && rv > p.sell) long = false;
        want[i] = long;
      }
      return want;
    }
    case 'bb-revert': {
      const b = bollinger(cl, Math.round(p.period), p.mult);
      let long = false;
      for (let i = 0; i < c.length; i++) {
        if (b.lower[i] == null) continue;
        if (!long && cl[i] < (b.lower[i] as number)) long = true;
        else if (long && cl[i] > (b.mid[i] as number)) long = false;
        want[i] = long;
      }
      return want;
    }
  }
}

export function runBacktest(c: Candle[], id: StrategyId, params: Record<string, number>, opt: BacktestOptions): BacktestResult {
  const want = signals(c, id, params);
  const a = atr(c, 14);
  let cash = opt.capital;
  let qty = 0;
  let entry = 0;
  let entryIdx = -1;
  let stop = 0;
  let costs = 0;
  let barsIn = 0;
  const trades: Trade[] = [];
  const equity: number[] = [];

  const close = (i: number, price: number, reason: Trade['reason']) => {
    const gross = qty * price;
    const cost = gross * opt.costPct;
    costs += cost;
    cash += gross - cost;
    const invested = qty * entry * (1 + opt.costPct);
    const pnl = gross - cost - invested;
    trades.push({ entryIdx, exitIdx: i, entry, exit: price, qty, pnl, pnlPct: (pnl / invested) * 100, reason });
    qty = 0;
  };

  for (let i = 0; i < c.length; i++) {
    // Act at today's open on yesterday's signal.
    if (i > 0) {
      const sig = want[i - 1];
      if (qty === 0 && sig) {
        const budget = cash * Math.min(1, Math.max(0.05, opt.allocation));
        const price = c[i].o;
        const q = Math.floor(budget / (price * (1 + opt.costPct)) * 1e6) / 1e6;
        if (q > 0) {
          const cost = q * price * opt.costPct;
          costs += cost;
          cash -= q * price + cost;
          qty = q;
          entry = price;
          entryIdx = i;
          const av = a[i - 1];
          stop = opt.stopAtr > 0 && av != null ? price - opt.stopAtr * av : 0;
        }
      } else if (qty > 0 && !sig) {
        close(i, c[i].o, 'signal');
      }
    }
    // Stop-loss check inside the bar (gap below stop fills at open).
    if (qty > 0 && stop > 0 && c[i].l <= stop) {
      close(i, Math.min(stop, c[i].o), 'stop');
    }
    if (qty > 0) barsIn++;
    equity.push(cash + qty * c[i].c);
  }
  if (qty > 0) {
    close(c.length - 1, c[c.length - 1].c, 'end');
    equity[equity.length - 1] = cash;
  }

  // Stats
  const total = (equity[equity.length - 1] / opt.capital - 1) * 100;
  const years = c.length / 250;
  const cagr = years > 0 ? (Math.pow(equity[equity.length - 1] / opt.capital, 1 / years) - 1) * 100 : 0;
  let peak = equity[0];
  let mdd = 0;
  for (const e of equity) {
    peak = Math.max(peak, e);
    mdd = Math.min(mdd, (e - peak) / peak);
  }
  const wins = trades.filter((t) => t.pnl > 0);
  const losses = trades.filter((t) => t.pnl <= 0);
  const grossW = wins.reduce((s, t) => s + t.pnl, 0);
  const grossL = -losses.reduce((s, t) => s + t.pnl, 0);
  const avgW = wins.length ? wins.reduce((s, t) => s + t.pnlPct, 0) / wins.length : 0;
  const avgL = losses.length ? losses.reduce((s, t) => s + t.pnlPct, 0) / losses.length : 0;
  const wr = trades.length ? wins.length / trades.length : 0;
  const rets: number[] = [];
  for (let i = 1; i < equity.length; i++) rets.push(equity[i] / equity[i - 1] - 1);
  const mean = rets.reduce((s, r) => s + r, 0) / (rets.length || 1);
  const sd = Math.sqrt(rets.reduce((s, r) => s + (r - mean) ** 2, 0) / (rets.length || 1));
  return {
    equity,
    trades,
    stats: {
      totalReturnPct: total,
      cagrPct: cagr,
      maxDrawdownPct: mdd * 100,
      winRatePct: wr * 100,
      profitFactor: grossL > 0 ? grossW / grossL : grossW > 0 ? Infinity : 0,
      avgWinPct: avgW,
      avgLossPct: avgL,
      expectancyPct: wr * avgW + (1 - wr) * avgL,
      trades: trades.length,
      exposurePct: (barsIn / c.length) * 100,
      sharpe: sd > 0 ? (mean / sd) * Math.sqrt(250) : 0,
      costsPaid: costs,
    },
  };
}
