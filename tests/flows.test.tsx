import { describe, expect, it, beforeEach } from 'vitest';
import { act } from 'react';
import { render, cleanup } from './rtl';
import { getState, resetAll } from '../src/lib/store';

function btn(root: HTMLElement, text: string | RegExp): HTMLButtonElement {
  const all = Array.from(root.querySelectorAll('button')) as HTMLButtonElement[];
  const b = (typeof text === 'string' ? all.find((x) => x.textContent?.trim() === text) : undefined) ?? all.find((x) => (typeof text === 'string' ? x.textContent?.trim().startsWith(text) : text.test(x.textContent ?? '')));
  if (!b) throw new Error('button not found: ' + text + ' in ' + all.map((x) => x.textContent).join(' | '));
  return b;
}
async function click(el: HTMLElement) {
  await act(async () => { el.click(); });
}

beforeEach(() => resetAll());

describe('flows', () => {
  it('onboarding builds a plan', async () => {
    const r = await render('/start');
    for (const t of ['18 – 24', 'Student', 'Total beginner']) await click(btn(r, t));
    await click(btn(r, 'Next'));
    for (const t of ['Trade for side income', 'Indian stocks', 'Minutes to days']) await click(btn(r, t));
    await click(btn(r, 'Next'));
    for (const t of ['₹10,000 – ₹1 lakh', 'Under ₹5,000', 'No', 'None']) await click(btn(r, t));
    await click(btn(r, 'Next'));
    for (const t of ['Sell to stop the pain', '30 minutes', 'Doing and practising']) await click(btn(r, t));
    await click(btn(r, 'Next'));
    const choices = Array.from(r.querySelectorAll('.choice')) as HTMLButtonElement[];
    // answer each of 6 questions with its first option
    for (let i = 0; i < 6; i++) await click(choices[i * 4]);
    await click(btn(r, 'Build my plan'));
    expect(getState().profile?.experience).toBe('none');
    expect(r.textContent).toContain('readiness');
    expect(r.textContent).toContain('Phase 1');
    cleanup();
  });

  it('a lesson quiz completes and awards XP', async () => {
    const r = await render('/lesson/f-compounding');
    const qs = Array.from(r.querySelectorAll('.quiz-q'));
    for (const q of qs) await click(q.querySelector('.opt') as HTMLButtonElement);
    await click(btn(r, 'Check my answers'));
    expect(getState().lessons['f-compounding']).toBeTruthy();
    expect(getState().xp).toBeGreaterThan(0);
    expect(getState().badges).toContain('first-step');
    cleanup();
  });

  it('replay: trade, step, finish, save', async () => {
    const r = await render('/labs/replay');
    await click(btn(r, 'Start session'));
    await click(btn(r, 'Place buy order'));
    for (let i = 0; i < 12; i++) await click(btn(r, 'Next bar'));
    await click(btn(r, 'End session'));
    expect(r.textContent).toContain('Report card');
    await click(btn(r, 'Save session'));
    const s = getState();
    expect(s.replays.length).toBe(1);
    expect(s.badges).toContain('first-replay');
    expect(s.journal.length).toBeGreaterThanOrEqual(1);
    cleanup();
  });

  it('backtest unseen-market check runs', async () => {
    const r = await render('/labs/backtest');
    await click(btn(r, 'Test on unseen market'));
    expect(r.textContent).toContain('(unseen)');
    cleanup();
  });

  it('import rejects bad backup', async () => {
    const { importData } = await import('../src/lib/store');
    expect(importData('{"v":1,"xp":5,"__proto__":{"polluted":true}}')).toBe('');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(({} as any).polluted).toBeUndefined();
    expect(importData('not json')).not.toBe('');
    expect(importData('x'.repeat(1_000_001))).not.toBe('');
  });
});
