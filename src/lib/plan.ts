import type { Profile } from './types';
import { TRACKS } from '../content';
import type { Track } from '../content/types';

export interface PlacementQ {
  q: string;
  options: string[];
  answer: number;
}

/** Short placement quiz shown during onboarding to judge real knowledge, not claimed knowledge. */
export const PLACEMENT: PlacementQ[] = [
  { q: 'Your FD pays 7% a year and inflation is 6%. Roughly what is your real return?', options: ['13%', '7%', '1%', 'Not sure'], answer: 2 },
  { q: 'Which account holds your shares in India?', options: ['Savings account', 'Demat account', 'UPI', 'Not sure'], answer: 1 },
  { q: 'A long lower wick on a candle usually means…', options: ['Sellers pushed price down but buyers pushed it back', 'The stock is halted', 'Volume was zero', 'Not sure'], answer: 0 },
  { q: 'Capital ₹1,00,000, risk 1% per trade, stop ₹10 below entry. How many shares?', options: ['10', '100', '1,000', 'Not sure'], answer: 1 },
  { q: 'After a 50% loss, what gain gets you back to even?', options: ['50%', '100%', '150%', 'Not sure'], answer: 1 },
  { q: 'An option buyer\'s maximum loss is…', options: ['Unlimited', 'The premium paid', 'The strike price', 'Not sure'], answer: 1 },
];

export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export interface PlanPhase {
  name: string;
  weeks: string;
  goal: string;
  tracks: Track[];
  labs: { id: string; why: string }[];
  exit: string;
}

export interface Plan {
  level: Level;
  persona: string;
  personaWhy: string;
  readiness: number;
  readinessNotes: { ok: boolean; text: string }[];
  liveTradingAllowed: boolean;
  safetyFirst: string[];
  phases: PlanPhase[];
  weeklyHours: number;
  routine: string[];
  rules: { label: string; value: string }[];
  mindsetFocus: string;
  milestones: string[];
  capitalNote: string;
}

const CAPITAL_MID: Record<Profile['capital'], number> = { none: 0, lt10k: 5000, '10k-1l': 50000, '1l-5l': 300000, '5l-25l': 1200000, '25lplus': 3000000 };

function rupee(n: number) {
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export function computeLevel(p: Profile): Level {
  const exp = { none: 0, investor: 1, 'new-trader': 1.4, trader: 2.4, pro: 3.2 }[p.experience];
  const quiz = p.quizTotal ? (p.quizScore / p.quizTotal) * 2 : 0;
  const s = exp + quiz;
  if (s >= 3.6) return 'Advanced';
  if (s >= 1.8) return 'Intermediate';
  return 'Beginner';
}

export function computePlan(p: Profile): Plan {
  const level = computeLevel(p);
  const minutes = Number(p.time);
  const weeklyHours = Math.round(((minutes * 6) / 60) * 10) / 10;

  // ---------- readiness ----------
  let r = 100;
  const notes: Plan['readinessNotes'] = [];
  if (p.emergencyFund === 'yes') notes.push({ ok: true, text: 'You have an emergency fund, so a bad trade cannot become a life problem.' });
  else if (p.emergencyFund === 'partly') {
    r -= 15;
    notes.push({ ok: false, text: 'Your emergency fund is only partly built. Finish it before trading with real money.' });
  } else {
    r -= 30;
    notes.push({ ok: false, text: 'No emergency fund yet. Build one before risking any money in markets.' });
  }
  if (p.debt === 'high') {
    r -= 35;
    notes.push({ ok: false, text: 'You have high-interest debt. Paying it off is a guaranteed return no trade can match.' });
  } else if (p.debt === 'low') {
    r -= 5;
    notes.push({ ok: true, text: 'Only low-cost debt: fine, as long as you never trade with borrowed money.' });
  } else notes.push({ ok: true, text: 'No debt pulling against you.' });
  if (p.capital === 'none') {
    r -= 15;
    notes.push({ ok: false, text: 'No trading capital yet: perfect time to learn and paper trade for free.' });
  }
  if (p.experience === 'none') r -= 15;
  if (p.reaction === 'sell') {
    r -= 10;
    notes.push({ ok: false, text: 'You said you would sell if your portfolio fell 20%. Practising with stops and small size in the Replay Lab will build that muscle.' });
  }
  if (p.reaction === 'buy-more') notes.push({ ok: true, text: 'You would buy more in a 20% fall. Good for long-term investing; in trading, only with a defined maximum loss.' });
  if (p.quizTotal) {
    const q = p.quizScore / p.quizTotal;
    if (q < 0.5) {
      r -= 15;
      notes.push({ ok: false, text: `Placement quiz: ${p.quizScore} of ${p.quizTotal}. The basics come first, and that is fine.` });
    } else notes.push({ ok: true, text: `Placement quiz: ${p.quizScore} of ${p.quizTotal}. You already know a fair bit.` });
  }
  if (minutes <= 15) r -= 5;
  if (p.ageBand === 'under18') {
    r = Math.min(r, 20);
    notes.push({ ok: false, text: 'Under 18: learn and paper trade freely here. Real accounts for minors need a guardian and come with restrictions on trading.' });
  }
  const readiness = Math.max(0, Math.min(100, r));
  const liveTradingAllowed = readiness >= 60 && p.ageBand !== 'under18' && p.debt !== 'high' && p.emergencyFund !== 'no';

  const safetyFirst: string[] = [];
  if (p.emergencyFund !== 'yes') safetyFirst.push('Build an emergency fund of 3 to 6 months of expenses (use the safety-net calculator in Money Foundations).');
  if (p.debt === 'high') safetyFirst.push('Pay off credit card and personal-loan debt before investing or trading.');
  if (p.saving === 'none') safetyFirst.push('Start saving something every month, even ₹500. The habit matters more than the amount.');
  if (!p.goals.includes('understand') && p.goals.every((g) => g === 'full-time')) safetyFirst.push('Keep your income source. Full-time trading needs years of records and large capital.');

  // ---------- persona ----------
  const active = p.goals.includes('side-income') || p.goals.includes('full-time') || p.markets.includes('fno');
  const longTerm = p.goals.includes('wealth') || p.goals.includes('retire') || p.markets.includes('mf');
  let persona = 'The Curious Explorer';
  let personaWhy = 'You want to understand how money and markets work before deciding what to do. That is the smartest place to start.';
  if (level === 'Beginner' && active) {
    persona = 'The Eager Starter';
    personaWhy = 'You want to trade actively, and your foundations are still forming. We will build skill and risk control first, so you start live trading only when the numbers say you are ready.';
  } else if (level === 'Beginner' && longTerm) {
    persona = 'The Wealth Builder';
    personaWhy = 'You want long-term wealth. Compounding, asset allocation and fundamentals will do most of the work, with trading skills as a bonus.';
  } else if (level === 'Intermediate' && active) {
    persona = 'The Developing Trader';
    personaWhy = 'You know the basics and some charting. Your next gains come from risk management, tested setups and discipline.';
  } else if (level === 'Intermediate') {
    persona = 'The Informed Investor';
    personaWhy = 'You understand markets reasonably well. Deeper fundamentals, valuation and a clear allocation plan will sharpen your results.';
  } else if (level === 'Advanced' && active) {
    persona = 'The Edge Hunter';
    personaWhy = 'You already trade. The plan focuses on measuring your edge honestly, controlling risk at portfolio level and mastering your psychology.';
  } else if (level === 'Advanced') {
    persona = 'The Seasoned Allocator';
    personaWhy = 'You know markets well. Use the advanced tracks to deepen derivatives, technology and strategy research.';
  }
  if (p.goals.includes('crypto') && !active && !longTerm) {
    persona = 'The Crypto Explorer';
    personaWhy = 'Your main interest is crypto. You will learn how it works, how to keep it safe and how India taxes it, plus the risk rules its volatility demands.';
  }

  // ---------- phases ----------
  const t = (id: string) => TRACKS.find((x) => x.id === id)!;
  const skipFoundations = level !== 'Beginner' && p.emergencyFund === 'yes' && p.debt !== 'high';
  const phase1: Track[] = skipFoundations ? [t('market')] : [t('foundations'), t('market')];
  const phase2: Track[] = [t('charts'), t('risk'), t('mindset')];
  const phase3: Track[] = [];
  if (active || p.markets.includes('stocks')) phase3.push(t('indicators'), t('strategies'));
  if (longTerm || p.markets.includes('stocks')) phase3.push(t('fundamentals'));
  if (p.goals.includes('crypto') || p.markets.includes('crypto')) phase3.push(t('crypto'));
  if (!phase3.length) phase3.push(t('indicators'), t('fundamentals'));
  const phase4: Track[] = [];
  if (p.markets.includes('fno') || level === 'Advanced') phase4.push(t('derivatives'));
  phase4.push(t('tech'));
  if (!phase3.includes(t('crypto'))) phase4.push(t('crypto'));
  if (!phase3.includes(t('fundamentals'))) phase4.push(t('fundamentals'));

  const minsPerWeekLessons = minutes * 6 * 0.6;
  const weeksFor = (tracks: Track[]) => Math.max(1, Math.ceil(tracks.reduce((s, tr) => s + tr.lessons.reduce((a, l) => a + l.minutes, 0), 0) / minsPerWeekLessons));
  let w = 0;
  const span = (tracks: Track[]) => {
    const start = w + 1;
    w += weeksFor(tracks);
    return start === w ? `Week ${start}` : `Weeks ${start}–${w}`;
  };

  const phases: PlanPhase[] = [
    { name: 'Phase 1 · Foundations', weeks: span(phase1), goal: skipFoundations ? 'Fill gaps in how the Indian market works.' : 'Understand money, safety nets and how the Indian market works.', tracks: phase1, labs: [{ id: 'money', why: 'See compounding and inflation with your own numbers.' }], exit: 'Finish every lesson quiz with 70% or more.' },
    { name: 'Phase 2 · Read the market, protect the money', weeks: span(phase2), goal: 'Read charts, size every trade from a stop, and know your own biases.', tracks: phase2, labs: [{ id: 'chart', why: 'Practise reading structure and levels.' }, { id: 'patterns', why: 'Drill pattern recognition.' }, { id: 'risk', why: 'Make position sizing automatic.' }], exit: 'Complete 10 replay sessions with a stop on every trade.' },
    { name: 'Phase 3 · Skills and strategies', weeks: span(phase3), goal: active ? 'Build 1–3 tested setups and write your trading plan.' : 'Learn to judge businesses and build your long-term allocation.', tracks: phase3, labs: active ? [{ id: 'backtest', why: 'Test every strategy before trusting it.' }, { id: 'replay', why: 'Paper trade your setups bar by bar.' }] : [{ id: 'backtest', why: 'See why buy-and-hold is hard to beat.' }], exit: active ? 'At least 30 replay trades with positive expectancy and 90% of rules followed.' : 'A written allocation plan and SIP set-up.' },
    { name: 'Phase 4 · Mastery', weeks: span(phase4), goal: 'Advanced tools: derivatives, market technology, and deeper research.', tracks: phase4, labs: [{ id: 'options', why: 'Understand option payoffs and Greeks before ever trading them.' }, { id: 'blockchain', why: 'See how a blockchain stays tamper-proof.' }], exit: 'Review your journal monthly; keep improving one rule at a time.' },
  ];

  // ---------- rules ----------
  const capital = CAPITAL_MID[p.capital];
  const riskPct = level === 'Beginner' ? 0.5 : 1;
  const tradingShare = level === 'Beginner' ? 0.1 : level === 'Intermediate' ? 0.2 : 0.3;
  const tradingCapital = capital * tradingShare;
  const rules: Plan['rules'] = [
    { label: 'Risk per trade', value: `${riskPct}% of trading capital${tradingCapital ? ` (about ${rupee((tradingCapital * riskPct) / 100)})` : ''}` },
    { label: 'Daily loss limit', value: `${level === 'Beginner' ? 2 : 3}% of trading capital, then stop for the day` },
    { label: 'Max open risk (heat)', value: level === 'Beginner' ? '3% total' : '6% total' },
    { label: 'Trades per day', value: level === 'Beginner' ? 'At most 2' : 'At most 3–4' },
    { label: 'F&O', value: level === 'Advanced' && liveTradingAllowed ? 'Only defined-risk structures, after the F&O track' : 'Not until you finish the F&O track and have 100+ profitable paper/stock trades' },
    { label: 'Crypto', value: `At most ${level === 'Beginner' ? 5 : 10}% of your total investments` },
  ];
  const capitalNote = capital
    ? liveTradingAllowed
      ? `A sensible active-trading pot for your level is about ${Math.round(tradingShare * 100)}% of your investable money: roughly ${rupee(tradingCapital)}. Keep the rest in long-term investments.`
      : 'Keep all your money out of active trading for now. Paper trade here until your readiness score passes 60 and the safety steps are done.'
    : 'You do not need any money to learn. Every lab here runs on simulated money.';

  // ---------- routine ----------
  const routine: string[] =
    minutes <= 15
      ? ['5 min: one short lesson section', '5 min: a widget or quiz', '5 min: one replay trade or journal note']
      : minutes <= 30
        ? ['15 min: one lesson', '10 min: a lab (chart, risk or replay)', '5 min: daily check-in and journal']
        : minutes <= 60
          ? ['25 min: lesson and its quiz', '25 min: lab practice (replay or backtest)', '10 min: journal and rules review']
          : ['40 min: lessons', '50 min: labs (replay, backtest, chart study)', '15 min: journal, check-in and weekly review prep', '15 min: read an annual report or market news'];

  const mindsetFocus = {
    sell: 'Fear of loss. In the Replay Lab, set your stop before every entry and let it, not your feelings, decide the exit. Watch how many "scary" pullbacks recover.',
    hold: 'Steady nerves. Make sure holding is a rule-based decision (thesis intact, stop not hit), not hope.',
    'buy-more': 'Confidence under pressure. Guard against averaging down without a limit; always define the maximum loss first.',
    unsure: 'Self-knowledge. Paper trade for a few weeks and record your emotion on every trade; your journal will tell you your pattern.',
  }[p.reaction];

  const milestones = [
    'Finish Money Foundations or pass its quizzes',
    'Complete your first replay session with a stop on every trade',
    'Size 20 trades with the position-size rule without errors',
    'Reach 30 replay trades with positive expectancy',
    'Write your trading plan (Strategies track, last lesson)',
    'Backtest one strategy and test it on an unseen market',
    liveTradingAllowed ? 'Go live with tiny size only after 3 months of rule-following paper results' : 'Finish your safety steps, then retake this profile',
  ];

  return { level, persona, personaWhy, readiness, readinessNotes: notes, liveTradingAllowed, safetyFirst, phases, weeklyHours, routine, rules, mindsetFocus, milestones, capitalNote };
}
