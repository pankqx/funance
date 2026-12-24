import type { Block, FlowEdge, FlowNode, QuizQ, StepItem, StepVisual, WidgetName } from './types';

export const p = (x: string): Block => ({ t: 'p', x });
export const h = (x: string): Block => ({ t: 'h', x });
export const ul = (...items: string[]): Block => ({ t: 'list', items });
export const ol = (...items: string[]): Block => ({ t: 'list', items, ordered: true });
export const tip = (x: string, title?: string): Block => ({ t: 'callout', kind: 'tip', x, title });
export const warn = (x: string, title?: string): Block => ({ t: 'callout', kind: 'warn', x, title });
export const india = (x: string, title?: string): Block => ({ t: 'callout', kind: 'india', x, title });
export const myth = (x: string, title?: string): Block => ({ t: 'callout', kind: 'myth', x, title });
export const pro = (x: string, title?: string): Block => ({ t: 'callout', kind: 'pro', x, title });
export const w = (name: WidgetName, props?: Record<string, string | number | boolean | string[]>): Block => ({ t: 'widget', w: name, props });
export const ex = (title: string, x: string): Block => ({ t: 'example', title, x });
export const table = (head: string[], ...rows: string[][]): Block => ({ t: 'table', head, rows });
export const steps = (...items: [string, string][]): Block => ({ t: 'steps', items: items.map(([title, x]) => ({ title, x })) });
export const keys = (...items: string[]): Block => ({ t: 'keys', items });
export const q = (question: string, options: string[], answer: number, why: string): QuizQ => ({ q: question, options, answer, why });

/** Flowchart box: n(id, label, row, col, kind?, detail?). */
export const n = (id: string, label: string, r: number, c: number, kind?: FlowNode['kind'], detail?: string): FlowNode => ({ id, label, r, c, kind, detail });
/** Flowchart: flow(title, nodes, [[from, to, label?], ...], note?). */
export const flow = (title: string, nodes: FlowNode[], edges: ([string, string] | [string, string, string])[], note?: string): Block => ({
  t: 'flow', title, nodes, note,
  edges: edges.map(([from, to, label]): FlowEdge => ({ from, to, label })),
});
/** One step of a step diagram: st(title, text, visual?). */
export const st = (title: string, x: string, visual?: StepVisual): StepItem => ({ title, x, visual });
/** Click-through step diagram. */
export const stepper = (title: string, ...items: StepItem[]): Block => ({ t: 'stepper', title, steps: items });
/** Quick check in the middle of a lesson. */
export const check = (question: string, options: string[], answer: number, why: string): Block => ({ t: 'check', q: question, options, answer, why });
