import type { Lesson, Track } from './types';
import { foundations } from './lessons/foundations';
import { market } from './lessons/market';
import { charts } from './lessons/charts';
import { indicators } from './lessons/indicators';
import { fundamentals } from './lessons/fundamentals';
import { risk } from './lessons/risk';
import { strategies } from './lessons/strategies';
import { mindset } from './lessons/mindset';
import { derivatives } from './lessons/derivatives';
import { crypto } from './lessons/crypto';
import { tech } from './lessons/tech';
import { firstTrade } from './lessons/firsttrade';

/** Date the curriculum's facts and rules were last checked. */
export const CONTENT_CHECKED = '24 December 2026';

export const TRACKS: Track[] = [foundations, market, firstTrade, charts, risk, indicators, mindset, strategies, fundamentals, crypto, derivatives, tech];

export const ALL_LESSONS: { lesson: Lesson; track: Track; index: number }[] = TRACKS.flatMap((t) => t.lessons.map((lesson, index) => ({ lesson, track: t, index })));

export function findLesson(id: string) {
  return ALL_LESSONS.find((x) => x.lesson.id === id);
}

export function findTrack(id: string) {
  return TRACKS.find((t) => t.id === id);
}

export const TOTAL_MINUTES = ALL_LESSONS.reduce((s, x) => s + x.lesson.minutes, 0);
