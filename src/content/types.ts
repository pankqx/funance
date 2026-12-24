export type WidgetName =
  | 'compound'
  | 'inflation'
  | 'sip-vs-lump'
  | 'candle'
  | 'chart-demo'
  | 'pattern-gallery'
  | 'orderbook'
  | 'position-size'
  | 'loss-recovery'
  | 'expectancy'
  | 'payoff'
  | 'hash'
  | 'mining'
  | 'leverage'
  | 'costs'
  | 'bias-check'
  | 'pe-calc'
  | 'halving'
  | 'emergency-fund';

export type Block =
  | { t: 'p'; x: string }
  | { t: 'h'; x: string }
  | { t: 'list'; items: string[]; ordered?: boolean }
  | { t: 'callout'; kind: 'tip' | 'warn' | 'india' | 'myth' | 'pro'; title?: string; x: string }
  | { t: 'widget'; w: WidgetName; props?: Record<string, string | number | boolean | string[]> }
  | { t: 'example'; title: string; x: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'steps'; items: { title: string; x: string }[] }
  | { t: 'keys'; items: string[] }
  | { t: 'flow'; title: string; nodes: FlowNode[]; edges: FlowEdge[]; note?: string }
  | { t: 'stepper'; title: string; steps: StepItem[] }
  | { t: 'check'; q: string; options: string[]; answer: number; why: string };

/** A box in a flowchart. r = row (0 = top), c = column (0..2). */
export interface FlowNode {
  id: string;
  label: string;
  r: number;
  c: number;
  kind?: 'start' | 'step' | 'decision' | 'end' | 'good' | 'bad';
  /** Shown when the learner clicks the box or the walkthrough reaches it. */
  detail?: string;
}

export interface FlowEdge {
  from: string;
  to: string;
  label?: string;
}

/** A tiny picture drawn for one step of a step diagram. */
export type StepVisual =
  | { kind: 'candles'; data: [number, number, number, number][]; mark?: number; level?: number; levelLabel?: string }
  | { kind: 'line'; values: number[]; mark?: number; level?: number; levelLabel?: string }
  | { kind: 'bars'; values: number[]; labels: string[]; unit?: string }
  | { kind: 'big'; value: string; sub?: string; tone?: 'up' | 'down' | 'accent' }
  | { kind: 'split'; left: [string, string]; right: [string, string] };

export interface StepItem {
  title: string;
  x: string;
  visual?: StepVisual;
}

export interface QuizQ {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  blocks: Block[];
  quiz: QuizQ[];
  /** Hook for a paid tier later. Everything is free today. */
  access?: 'free' | 'pro';
}

export type TrackLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'All levels';

export interface Track {
  id: string;
  title: string;
  short: string;
  level: TrackLevel;
  color: string;
  glyph: string;
  blurb: string;
  outcomes: string[];
  lessons: Lesson[];
  /** Labs that pair with this track. */
  labs?: string[];
}
