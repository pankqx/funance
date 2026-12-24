import { describe, expect, it } from 'vitest';
import { MISSIONS, taskPoints } from '../src/lib/guided';

describe('guided labs', () => {
  for (const m of MISSIONS) {
    it(`${m.id}: every task has a reachable, checkable answer`, () => {
      const x = m.build();
      for (const k of x.c) expect(k.h >= Math.max(k.o, k.c) && k.l <= Math.min(k.o, k.c)).toBe(true);
      for (const [key, v] of Object.entries(x.k)) expect(Number.isFinite(v), `${m.id}.${key}`).toBe(true);
      for (const t of m.tasks) {
        if (t.type === 'pick-candle') {
          const a = t.answer(x);
          expect(a, t.prompt).toBeGreaterThanOrEqual(0);
          expect(a).toBeLessThan(x.c.length);
          expect(t.check(a, x), t.prompt).toBe(true);
          // not every candle is right
          expect(x.c.filter((_, i) => t.check(i, x)).length, t.prompt).toBeLessThan(x.c.length / 3);
        }
        if (t.type === 'pick-price') {
          expect(t.check(t.answer(x), x), t.prompt).toBe(true);
          expect(t.check(Math.max(...x.c.map((k) => k.h)) * 1.05, x)).toBe(false);
        }
        if (t.type === 'choose') expect(t.correct).toBeLessThan(t.options.length);
      }
    });
  }
  it('trend mission breaks after the top', () => {
    const x = MISSIONS.find((m) => m.id === 'g-trend')!.build();
    expect(x.k.brk).toBeGreaterThan(x.k.top);
  });
  it('RSI mission really shows a bearish divergence', () => {
    const x = MISSIONS.find((m) => m.id === 'g-rsi')!.build();
    expect(x.k.over).toBeGreaterThan(0);
    expect(x.k.h2).toBeGreaterThan(x.k.h1);
    expect(x.k.r2).toBeLessThan(x.k.r1);
  });
  it('plan mission stop sits below the swing low', () => {
    const x = MISSIONS.find((m) => m.id === 'g-plan')!.build();
    expect(x.k.stop).toBeLessThan(x.k.swingLow);
    expect(x.k.swingLow).toBeLessThan(x.k.entry);
  });
  it('golden cross happens after the low', () => {
    const x = MISSIONS.find((m) => m.id === 'g-averages')!.build();
    expect(x.k.cross).toBeGreaterThan(40);
  });
  it('scores', () => {
    expect(taskPoints(0, 0, false)).toBe(100);
    expect(taskPoints(1, 1, false)).toBe(55);
    expect(taskPoints(9, 9, false)).toBe(20);
    expect(taskPoints(0, 0, true)).toBe(0);
  });
});
