import { useSyncExternalStore } from 'react';
import type { AppState, Checkin, JournalEntry, Profile, ReplaySummary } from './types';
import { todayKey } from './format';
import { ACCENT_IDS, type AccentId } from './themes';

// Everything a learner does stays in their own browser (localStorage).
// Nothing is sent to any server. Data read back is always validated, because
// localStorage and imported files can be edited by anyone.

const KEY = 'ticklore:v1';
const MAX_TEXT = 2000;
const MAX_JOURNAL = 500;
const MAX_CHECKINS = 400;
const MAX_REPLAYS = 200;
const MAX_RULES = 30;
export const MAX_IMPORT_BYTES = 1_000_000;

export const DEFAULT_RULES = [
  'I risk at most 1% of my trading capital on a single trade.',
  'Every trade has a stop-loss before I enter it.',
  'I stop trading for the day after losing 3% of my trading capital.',
  'No trade because of a tip, a Telegram group or FOMO.',
  'I write every trade in my journal, win or lose.',
];

export function defaultState(): AppState {
  return {
    v: 1,
    profile: null,
    profileAt: '',
    lessons: {},
    xp: 0,
    activeDays: [],
    journal: [],
    checkins: [],
    rules: [...DEFAULT_RULES],
    replays: [],
    guided: {},
    badges: [],
    theme: 'dark',
    accent: 'blue',
    notes: {},
    tier: 'free',
  };
}

const str = (v: unknown, max = MAX_TEXT): string => (typeof v === 'string' ? v.slice(0, max) : '');
const numv = (v: unknown, lo = -1e15, hi = 1e15): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);
const bool = (v: unknown): boolean => v === true;
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const SAFE_ID = /^[a-z0-9-]{1,80}$/;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

function cleanProfile(v: unknown): Profile | null {
  const p = obj(v);
  if (!Object.keys(p).length) return null;
  const goals = arr(p.goals).filter((g): g is Profile['goals'][number] => typeof g === 'string' && ['understand', 'wealth', 'side-income', 'full-time', 'crypto', 'retire'].includes(g));
  const markets = arr(p.markets).filter((g): g is Profile['markets'][number] => typeof g === 'string' && ['stocks', 'mf', 'fno', 'crypto', 'commodities'].includes(g));
  return {
    nickname: str(p.nickname, 30),
    ageBand: oneOf(p.ageBand, ['under18', '18-24', '25-34', '35-49', '50plus'] as const, '18-24'),
    occupation: oneOf(p.occupation, ['student', 'salaried', 'business', 'homemaker', 'retired', 'other'] as const, 'other'),
    experience: oneOf(p.experience, ['none', 'investor', 'new-trader', 'trader', 'pro'] as const, 'none'),
    goals: Array.from(new Set(goals)),
    markets: Array.from(new Set(markets)),
    capital: oneOf(p.capital, ['none', 'lt10k', '10k-1l', '1l-5l', '5l-25l', '25lplus'] as const, 'none'),
    saving: oneOf(p.saving, ['none', 'lt5k', '5k-20k', '20k-50k', '50kplus'] as const, 'none'),
    emergencyFund: oneOf(p.emergencyFund, ['yes', 'partly', 'no'] as const, 'no'),
    debt: oneOf(p.debt, ['none', 'low', 'high'] as const, 'none'),
    reaction: oneOf(p.reaction, ['sell', 'hold', 'buy-more', 'unsure'] as const, 'unsure'),
    time: oneOf(p.time, ['15', '30', '60', '120'] as const, '30'),
    horizon: oneOf(p.horizon, ['days', 'months', 'years'] as const, 'years'),
    style: oneOf(p.style, ['visual', 'reading', 'doing'] as const, 'doing'),
    quizScore: Math.round(numv(p.quizScore, 0, 20)),
    quizTotal: Math.round(numv(p.quizTotal, 0, 20)),
  };
}

function cleanJournal(v: unknown): JournalEntry {
  const j = obj(v);
  return {
    id: str(j.id, 40) || Math.random().toString(36).slice(2),
    at: str(j.at, 40),
    instrument: str(j.instrument, 60),
    side: oneOf(j.side, ['long', 'short'] as const, 'long'),
    entry: numv(j.entry, 0),
    exit: numv(j.exit, 0),
    qty: numv(j.qty, 0),
    pnl: numv(j.pnl),
    setup: str(j.setup, 120),
    emotion: str(j.emotion, 60),
    followedPlan: bool(j.followedPlan),
    note: str(j.note),
    source: oneOf(j.source, ['replay', 'manual'] as const, 'manual'),
  };
}

function cleanCheckin(v: unknown): Checkin {
  const c = obj(v);
  return {
    date: DATE_KEY.test(str(c.date, 10)) ? str(c.date, 10) : todayKey(),
    mood: Math.round(numv(c.mood, 1, 5)) || 3,
    sleep: Math.round(numv(c.sleep, 1, 5)) || 3,
    focus: Math.round(numv(c.focus, 1, 5)) || 3,
    urge: Math.round(numv(c.urge, 1, 5)) || 3,
    note: str(c.note, 500),
  };
}

function cleanReplay(v: unknown): ReplaySummary {
  const r = obj(v);
  return {
    id: str(r.id, 40),
    at: str(r.at, 40),
    instrument: str(r.instrument, 60),
    scenario: str(r.scenario, 60),
    startCash: numv(r.startCash, 0),
    endCash: numv(r.endCash, 0),
    trades: Math.round(numv(r.trades, 0, 1e6)),
    winRate: numv(r.winRate, 0, 100),
    maxDrawdownPct: numv(r.maxDrawdownPct, -100, 0),
  };
}

export function sanitizeState(raw: unknown): AppState {
  const d = defaultState();
  const s = obj(raw);
  if (s.v !== 1) return d;
  const lessons: AppState['lessons'] = {};
  for (const [k, v] of Object.entries(obj(s.lessons))) {
    if (!SAFE_ID.test(k)) continue;
    const o = obj(v);
    lessons[k] = { score: numv(o.score, 0, 100), at: str(o.at, 40) };
  }
  const notes: AppState['notes'] = {};
  for (const [k, v] of Object.entries(obj(s.notes))) {
    if (SAFE_ID.test(k)) notes[k] = str(v, 5000);
  }
  const rules = arr(s.rules).map((r) => str(r, 200)).filter(Boolean).slice(0, MAX_RULES);
  return {
    v: 1,
    profile: cleanProfile(s.profile),
    profileAt: str(s.profileAt, 40),
    lessons,
    xp: Math.round(numv(s.xp, 0, 1e7)),
    activeDays: arr(s.activeDays).map((x) => str(x, 10)).filter((x) => DATE_KEY.test(x)).slice(-400),
    journal: arr(s.journal).slice(-MAX_JOURNAL).map(cleanJournal),
    checkins: arr(s.checkins).slice(-MAX_CHECKINS).map(cleanCheckin),
    rules: rules.length ? rules : d.rules,
    replays: arr(s.replays).slice(-MAX_REPLAYS).map(cleanReplay),
    guided: Object.fromEntries(
      Object.entries(obj(s.guided))
        .filter(([k, v]) => SAFE_ID.test(k) && typeof v === 'number' && Number.isFinite(v))
        .slice(0, 100)
        .map(([k, v]) => [k, Math.round(Math.min(100, Math.max(0, v as number)))]),
    ),
    badges: arr(s.badges).map((b) => str(b, 40)).filter((b) => SAFE_ID.test(b)).slice(0, 100),
    theme: oneOf(s.theme, ['dark', 'light'] as const, 'dark'),
    accent: oneOf(s.accent, ACCENT_IDS, 'blue'),
    notes,
    tier: 'free',
  };
}

// Some browsers throw on any access to localStorage (blocked cookies, sandboxed frames).
function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function load(): AppState {
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return defaultState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    storage()?.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (private mode). The app keeps working in memory.
  }
}

export function getState(): AppState {
  return state;
}

export function setState(fn: (s: AppState) => AppState) {
  state = fn(state);
  persist();
  listeners.forEach((l) => l());
}

export function useApp(): AppState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

// Another tab changed the data: reload it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });
}

// ---------- actions ----------

export function markActive() {
  const t = todayKey();
  if (state.activeDays[state.activeDays.length - 1] === t) return;
  setState((s) => ({ ...s, activeDays: [...s.activeDays, t].slice(-400) }));
}

export function addXp(n: number) {
  setState((s) => ({ ...s, xp: s.xp + Math.max(0, Math.round(n)) }));
}

export function completeLesson(id: string, score: number) {
  if (!SAFE_ID.test(id)) return;
  const prev = state.lessons[id];
  const gain = prev ? (score > prev.score ? 10 : 0) : 50 + Math.round(score / 2);
  setState((s) => ({
    ...s,
    lessons: { ...s.lessons, [id]: { score: Math.max(score, prev?.score ?? 0), at: new Date().toISOString() } },
    xp: s.xp + gain,
  }));
  markActive();
  return gain;
}

export function saveProfile(p: Profile) {
  const isNew = !state.profile;
  setState((s) => ({ ...s, profile: cleanProfile(p), profileAt: new Date().toISOString(), xp: s.xp + (isNew ? 100 : 0) }));
  markActive();
}

export function addJournal(e: Omit<JournalEntry, 'id' | 'at'>) {
  const entry = cleanJournal({ ...e, id: Math.random().toString(36).slice(2, 12), at: new Date().toISOString() });
  setState((s) => ({ ...s, journal: [...s.journal, entry].slice(-MAX_JOURNAL), xp: s.xp + 5 }));
}

export function updateJournal(id: string, patch: Partial<JournalEntry>) {
  setState((s) => ({ ...s, journal: s.journal.map((j) => (j.id === id ? cleanJournal({ ...j, ...patch, id: j.id, at: j.at }) : j)) }));
}

export function deleteJournal(id: string) {
  setState((s) => ({ ...s, journal: s.journal.filter((j) => j.id !== id) }));
}

export function saveCheckin(c: Checkin) {
  const clean = cleanCheckin(c);
  setState((s) => {
    const others = s.checkins.filter((x) => x.date !== clean.date);
    const first = others.length === s.checkins.length;
    return { ...s, checkins: [...others, clean].slice(-MAX_CHECKINS), xp: s.xp + (first ? 10 : 0) };
  });
  markActive();
}

export function setRules(rules: string[]) {
  setState((s) => ({ ...s, rules: rules.map((r) => r.slice(0, 200)).filter((r) => r.trim()).slice(0, MAX_RULES) }));
}

export function addReplay(r: Omit<ReplaySummary, 'id' | 'at'>) {
  const clean = cleanReplay({ ...r, id: Math.random().toString(36).slice(2, 12), at: new Date().toISOString() });
  setState((s) => ({ ...s, replays: [...s.replays, clean].slice(-MAX_REPLAYS), xp: s.xp + 25 }));
  markActive();
}

/** Save a guided-lab score; keeps the best one and gives XP the first time. */
export function saveGuided(id: string, score: number): boolean {
  if (!SAFE_ID.test(id)) return false;
  const sc = Math.round(Math.min(100, Math.max(0, score)));
  const prev = state.guided[id];
  setState((s) => ({ ...s, guided: { ...s.guided, [id]: Math.max(prev ?? 0, sc) }, xp: s.xp + (prev == null ? 40 : 0) }));
  return prev == null || sc > prev;
}

export function awardBadge(id: string) {
  if (!SAFE_ID.test(id) || state.badges.includes(id)) return false;
  setState((s) => ({ ...s, badges: [...s.badges, id], xp: s.xp + 30 }));
  return true;
}

export function setTheme(theme: 'dark' | 'light') {
  setState((s) => ({ ...s, theme }));
}

export function setAccent(accent: AccentId) {
  if (!ACCENT_IDS.includes(accent)) return;
  setState((s) => ({ ...s, accent }));
}

export function saveNote(lessonId: string, text: string) {
  if (!SAFE_ID.test(lessonId)) return;
  setState((s) => ({ ...s, notes: { ...s.notes, [lessonId]: text.slice(0, 5000) } }));
}

export function resetAll() {
  state = defaultState();
  persist();
  listeners.forEach((l) => l());
}

export function exportData(): string {
  return JSON.stringify(state, null, 2);
}

/** Returns an error message, or '' on success. */
export function importData(text: string): string {
  if (text.length > MAX_IMPORT_BYTES) return 'That file is too big to be a Ticklore backup.';
  try {
    const parsed: unknown = JSON.parse(text);
    if (obj(parsed).v !== 1) return 'That file is not a Ticklore backup.';
    state = sanitizeState(parsed);
    persist();
    listeners.forEach((l) => l());
    return '';
  } catch {
    return 'That file could not be read as a Ticklore backup.';
  }
}

// ---------- levels ----------

export const LEVELS = [
  { name: 'Rookie', xp: 0 },
  { name: 'Apprentice', xp: 300 },
  { name: 'Chart Reader', xp: 800 },
  { name: 'Analyst', xp: 1600 },
  { name: 'Strategist', xp: 2800 },
  { name: 'Risk Master', xp: 4200 },
  { name: 'Market Sage', xp: 6000 },
];

export function levelFor(xp: number) {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) idx = i;
  const next = LEVELS[idx + 1];
  return { idx, name: LEVELS[idx].name, next: next?.name ?? null, progress: next ? (xp - LEVELS[idx].xp) / (next.xp - LEVELS[idx].xp) : 1, toNext: next ? next.xp - xp : 0 };
}

export function streak(days: string[]): number {
  if (!days.length) return 0;
  const set = new Set(days);
  let count = 0;
  const d = new Date();
  // Allow today to be not yet active.
  if (!set.has(todayKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(todayKey(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
