import { describe, expect, it } from 'vitest';
import { ALL_LESSONS, TRACKS } from '../src/content';
import type { Block } from '../src/content/types';

const of = <T extends Block['t']>(blocks: Block[], t: T) => blocks.filter((b) => b.t === t) as Extract<Block, { t: T }>[];

describe('curriculum quality', () => {
  it('lesson ids are unique', () => {
    const ids = ALL_LESSONS.map((x) => x.lesson.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const { lesson } of ALL_LESSONS) {
    describe(lesson.id, () => {
      it('has a flowchart, a step diagram and a quick check', () => {
        expect(of(lesson.blocks, 'flow').length, 'flow').toBeGreaterThan(0);
        expect(of(lesson.blocks, 'stepper').length, 'stepper').toBeGreaterThan(0);
        expect(of(lesson.blocks, 'check').length, 'check').toBeGreaterThan(0);
      });
      it('has at least 4 quiz questions with valid answers', () => {
        expect(lesson.quiz.length).toBeGreaterThanOrEqual(4);
        for (const q of lesson.quiz) expect(q.answer).toBeLessThan(q.options.length);
        for (const c of of(lesson.blocks, 'check')) expect(c.answer).toBeLessThan(c.options.length);
      });
      it('flowcharts are well formed', () => {
        for (const f of of(lesson.blocks, 'flow')) {
          const ids = new Set(f.nodes.map((nd) => nd.id));
          expect(ids.size, `${f.title}: duplicate node ids`).toBe(f.nodes.length);
          const cells = new Set(f.nodes.map((nd) => `${nd.r},${nd.c}`));
          expect(cells.size, `${f.title}: two boxes in one cell`).toBe(f.nodes.length);
          for (const nd of f.nodes) {
            expect(nd.c, `${f.title}: column`).toBeGreaterThanOrEqual(0);
            expect(nd.c, `${f.title}: column`).toBeLessThanOrEqual(2);
            expect(nd.r).toBeGreaterThanOrEqual(0);
            expect(nd.label.length, `${f.title}: label "${nd.label}" too long`).toBeLessThanOrEqual(34);
          }
          for (const e of f.edges) {
            expect(ids.has(e.from), `${f.title}: edge from ${e.from}`).toBe(true);
            expect(ids.has(e.to), `${f.title}: edge to ${e.to}`).toBe(true);
            if (e.label) expect(e.label.length, `${f.title}: edge label "${e.label}"`).toBeLessThanOrEqual(18);
          }
          expect(f.nodes.length).toBeGreaterThanOrEqual(3);
        }
      });
      it('step diagrams have 3 or more steps', () => {
        for (const s of of(lesson.blocks, 'stepper')) {
          expect(s.steps.length).toBeGreaterThanOrEqual(3);
          for (const step of s.steps) {
            const v = step.visual;
            if (v?.kind === 'candles') for (const [o, h, l, c] of v.data) expect(h >= Math.max(o, c) && l <= Math.min(o, c), `${s.title}: bad candle`).toBe(true);
            if (v?.kind === 'bars') expect(v.values.length).toBe(v.labels.length);
          }
        }
      });
    });
  }

  it('tracks have outcomes', () => {
    for (const t of TRACKS) expect(t.outcomes.length).toBeGreaterThan(2);
  });
});
