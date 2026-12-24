export type AgeBand = 'under18' | '18-24' | '25-34' | '35-49' | '50plus';
export type Occupation = 'student' | 'salaried' | 'business' | 'homemaker' | 'retired' | 'other';
export type Experience = 'none' | 'investor' | 'new-trader' | 'trader' | 'pro';
export type Goal = 'understand' | 'wealth' | 'side-income' | 'full-time' | 'crypto' | 'retire';
export type Market = 'stocks' | 'mf' | 'fno' | 'crypto' | 'commodities';
export type Capital = 'none' | 'lt10k' | '10k-1l' | '1l-5l' | '5l-25l' | '25lplus';
export type Saving = 'none' | 'lt5k' | '5k-20k' | '20k-50k' | '50kplus';
export type YesPartNo = 'yes' | 'partly' | 'no';
export type Debt = 'none' | 'low' | 'high';
export type Reaction = 'sell' | 'hold' | 'buy-more' | 'unsure';
export type TimePerDay = '15' | '30' | '60' | '120';
export type Horizon = 'days' | 'months' | 'years';
export type LearnStyle = 'visual' | 'reading' | 'doing';

export interface Profile {
  nickname: string;
  ageBand: AgeBand;
  occupation: Occupation;
  experience: Experience;
  goals: Goal[];
  markets: Market[];
  capital: Capital;
  saving: Saving;
  emergencyFund: YesPartNo;
  debt: Debt;
  reaction: Reaction;
  time: TimePerDay;
  horizon: Horizon;
  style: LearnStyle;
  /** Number right out of the placement questions. */
  quizScore: number;
  quizTotal: number;
}

export interface JournalEntry {
  id: string;
  at: string;
  instrument: string;
  side: 'long' | 'short';
  entry: number;
  exit: number;
  qty: number;
  pnl: number;
  setup: string;
  emotion: string;
  followedPlan: boolean;
  note: string;
  source: 'replay' | 'manual';
}

export interface Checkin {
  date: string;
  mood: number; // 1..5
  sleep: number; // 1..5
  focus: number; // 1..5
  urge: number; // urge to trade 1..5
  note: string;
}

export interface ReplaySummary {
  id: string;
  at: string;
  instrument: string;
  scenario: string;
  startCash: number;
  endCash: number;
  trades: number;
  winRate: number;
  maxDrawdownPct: number;
}

export interface AppState {
  v: 1;
  profile: Profile | null;
  profileAt: string;
  lessons: Record<string, { score: number; at: string }>;
  xp: number;
  activeDays: string[];
  journal: JournalEntry[];
  checkins: Checkin[];
  rules: string[];
  replays: ReplaySummary[];
  /** Best score (0-100) per guided lab mission. */
  guided: Record<string, number>;
  badges: string[];
  theme: 'dark' | 'light';
  /** Colour theme id from lib/themes. */
  accent: import('./themes').AccentId;
  notes: Record<string, string>;
  /** Plan tier kept for the future. Everything is free today. */
  tier: 'free';
}
