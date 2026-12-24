import { describe, expect, it } from 'vitest';
import { render, cleanup } from './rtl';
import { ALL_LESSONS } from '../src/content';

const ROUTES = ['/', '/learn', '/learn/risk', '/labs', '/labs/chart', '/labs/replay', '/labs/backtest', '/labs/risk', '/labs/options', '/labs/patterns', '/labs/blockchain', '/labs/money', '/start', '/plan', '/mindset', '/glossary', '/about', '/me', '/nope'];

describe('every page renders', () => {
  for (const r of ROUTES) {
    it(r, async () => {
      const el = await render(r);
      expect(el.textContent?.length).toBeGreaterThan(50);
      expect(el.textContent).not.toContain('Loading the lab');
      expect(el.querySelector('h1')).toBeTruthy();
      cleanup();
    });
  }
  it('every lesson renders', async () => {
    for (const { lesson } of ALL_LESSONS) {
      const el = await render(`/lesson/${lesson.id}`);
      expect(el.textContent).toContain(lesson.title);
      cleanup();
    }
  }, 60000);
});
