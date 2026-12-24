import type { Block, QuizQ, WidgetName } from './types';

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
