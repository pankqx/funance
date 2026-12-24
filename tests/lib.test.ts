import { describe, expect, it } from 'vitest';
import { sma, ema, rsi, atr, bollinger, macd } from '../src/lib/indicators';
import { generateSeries, INSTRUMENTS, SCENARIOS, quickSeries } from '../src/lib/market';
import { runBacktest, STRATEGIES } from '../src/lib/backtest';
import { blackScholes, strategyPayoff } from '../src/lib/options';
import { sanitizeState, defaultState } from '../src/lib/store';
import { computePlan } from '../src/lib/plan';
import type { Profile } from '../src/lib/types';
import { ALL_LESSONS, TRACKS } from '../src/content';
import { WIDGETS } from '../src/components/widgets';

describe('indicators', () => {
  it('sma and ema', () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
    const e = ema([1, 2, 3, 4, 5], 3);
    expect(e[2]).toBe(2);
    expect(e[3]).toBeCloseTo(3);
  });
  it('rsi stays in 0..100 and is 100 for only-up series', () => {
    const up = Array.from({ length: 30 }, (_, i) => i + 1);
    expect(rsi(up)[29]).toBe(100);
    const c = quickSeries(3, 200).map((x) => x.c);
    for (const v of rsi(c)) if (v != null) expect(v).toBeGreaterThanOrEqual(0), expect(v).toBeLessThanOrEqual(100);
  });
  it('atr positive, bollinger upper ≥ lower, macd lengths', () => {
    const c = quickSeries(5, 200);
    expect(atr(c).filter((x) => x != null).every((x) => (x as number) > 0)).toBe(true);
    const b = bollinger(c.map((x) => x.c));
    b.upper.forEach((u, i) => { if (u != null) expect(u).toBeGreaterThanOrEqual(b.lower[i] as number); });
    expect(macd(c.map((x) => x.c)).hist.length).toBe(200);
  });
});

describe('market simulator', () => {
  it('is deterministic and OHLC-consistent', () => {
    for (const inst of INSTRUMENTS) for (const sc of SCENARIOS) {
      const a = generateSeries(inst, sc, 9);
      const b = generateSeries(inst, sc, 9);
      expect(a).toEqual(b);
      for (const k of a) {
        expect(k.h).toBeGreaterThanOrEqual(Math.max(k.o, k.c));
        expect(k.l).toBeLessThanOrEqual(Math.min(k.o, k.c));
        expect(k.l).toBeGreaterThan(0);
      }
    }
  });
});

describe('backtester', () => {
  it('runs every strategy without NaN and buy-hold tracks price', () => {
    const c = generateSeries(INSTRUMENTS[0], SCENARIOS[1], 4);
    for (const s of STRATEGIES) {
      const p = Object.fromEntries(s.params.map((x) => [x.key, x.def]));
      const r = runBacktest(c, s.id, p, { capital: 100000, costPct: 0.001, stopAtr: 2, allocation: 1 });
      expect(Number.isFinite(r.stats.totalReturnPct)).toBe(true);
      expect(r.equity.length).toBe(c.length);
    }
    const bh = runBacktest(c, 'buy-hold', {}, { capital: 100000, costPct: 0, stopAtr: 0, allocation: 1 });
    const priceRet = (c[c.length - 1].c / c[1].o - 1) * 100;
    expect(bh.stats.totalReturnPct).toBeCloseTo(priceRet, 0);
  });
});

describe('options', () => {
  it('put-call parity holds', () => {
    const S = 22000, K = 22000, T = 30 / 365, r = 0.065, v = 0.15;
    const c = blackScholes('call', S, K, T, r, v).price;
    const p = blackScholes('put', S, K, T, r, v).price;
    expect(c - p).toBeCloseTo(S - K * Math.exp(-r * T), 4);
  });
  it('bull call spread payoff is bounded', () => {
    const legs = [
      { id: 'a', kind: 'call' as const, side: 'buy' as const, strike: 22000, lots: 1, premium: 200 },
      { id: 'b', kind: 'call' as const, side: 'sell' as const, strike: 22400, lots: 1, premium: 60 },
    ];
    expect(strategyPayoff(legs, 30000, 1)).toBeCloseTo(400 - 140);
    expect(strategyPayoff(legs, 10000, 1)).toBeCloseTo(-140);
  });
});

describe('store sanitizer', () => {
  it('rejects junk and keeps valid data', () => {
    expect(sanitizeState('nope')).toEqual(defaultState());
    expect(sanitizeState({ v: 2 })).toEqual(defaultState());
    const s = sanitizeState({ v: 1, xp: 'lots', lessons: { 'f-compounding': { score: 900 }, '<img src=x onerror=1>': { score: 1 } }, theme: 'neon', journal: [{ note: 'x'.repeat(5000), entry: 'NaN' }], rules: [] });
    expect(s.xp).toBe(0);
    expect(Object.keys(s.lessons)).toEqual(['f-compounding']);
    expect(s.lessons['f-compounding'].score).toBe(100);
    expect(s.theme).toBe('dark');
    expect(s.accent).toBe('blue');
    expect(sanitizeState({ v: 1, accent: 'teal' }).accent).toBe('teal');
    expect(sanitizeState({ v: 1, accent: 'pink' }).accent).toBe('blue');
    expect(s.journal[0].note.length).toBe(2000);
    expect(s.journal[0].entry).toBe(0);
    expect(s.rules.length).toBeGreaterThan(0);
    expect(s.tier).toBe('free');
  });
});

describe('content integrity', () => {
  it('ids unique, quizzes valid, widgets exist', () => {
    const ids = ALL_LESSONS.map((x) => x.lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(TRACKS.map((t) => t.id)).size).toBe(TRACKS.length);
    for (const { lesson } of ALL_LESSONS) {
      expect(/^[a-z0-9-]+$/.test(lesson.id)).toBe(true);
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(3);
      for (const q of lesson.quiz) {
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
      }
      for (const b of lesson.blocks) if (b.t === 'widget') expect(WIDGETS[b.w]).toBeTruthy();
    }
  });
});

describe('plan', () => {
  const base: Profile = { nickname: '', ageBand: '18-24', occupation: 'student', experience: 'none', goals: ['side-income'], markets: ['stocks'], capital: '10k-1l', saving: 'lt5k', emergencyFund: 'no', debt: 'none', reaction: 'sell', time: '30', horizon: 'days', style: 'doing', quizScore: 2, quizTotal: 6 };
  it('beginner without safety net cannot go live', () => {
    const p = computePlan(base);
    expect(p.level).toBe('Beginner');
    expect(p.liveTradingAllowed).toBe(false);
    expect(p.phases.length).toBe(4);
    expect(p.phases[0].tracks[0].id).toBe('foundations');
  });
  it('experienced trader with safety net is advanced', () => {
    const p = computePlan({ ...base, experience: 'pro', emergencyFund: 'yes', quizScore: 6, markets: ['fno', 'stocks'], reaction: 'hold', capital: '5l-25l' });
    expect(p.level).toBe('Advanced');
    expect(p.liveTradingAllowed).toBe(true);
    expect(p.phases.flatMap((x) => x.tracks).some((t) => t.id === 'derivatives')).toBe(true);
  });
  it('under-18 is never live', () => {
    expect(computePlan({ ...base, ageBand: 'under18', emergencyFund: 'yes', experience: 'pro', quizScore: 6 }).liveTradingAllowed).toBe(false);
  });
});
