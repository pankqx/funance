import { TRACKS } from '../content';
import { awardBadge, getState } from './store';
import { MISSIONS } from './guided';

export const BADGES: { id: string; name: string; icon: string; how: string }[] = [
  { id: 'first-step', name: 'First step', icon: '👣', how: 'Finish your first lesson' },
  { id: 'profiled', name: 'Know thyself', icon: '🧭', how: 'Build your personal plan' },
  { id: 'scholar-10', name: 'Scholar', icon: '📚', how: 'Finish 10 lessons' },
  { id: 'scholar-40', name: 'Deep diver', icon: '🌊', how: 'Finish 40 lessons' },
  { id: 'perfect', name: 'Sharp mind', icon: '🎯', how: 'Score 100% on a lesson quiz' },
  { id: 'track-done', name: 'Track complete', icon: '🏁', how: 'Finish every lesson in a track' },
  { id: 'risk-master', name: 'Risk master', icon: '🛡️', how: 'Finish the Risk Management track' },
  { id: 'first-replay', name: 'Paper trader', icon: '📈', how: 'Finish a replay session' },
  { id: 'green-replay', name: 'In the green', icon: '💹', how: 'Finish a replay session in profit' },
  { id: 'disciplined', name: 'Disciplined', icon: '🧘', how: 'Finish a replay session with a stop on every trade' },
  { id: 'backtester', name: 'Researcher', icon: '🔬', how: 'Run a backtest on an unseen market' },
  { id: 'journal-10', name: 'Journal keeper', icon: '📓', how: 'Write 10 journal entries' },
  { id: 'checkin-7', name: 'Steady', icon: '🌱', how: 'Do 7 daily check-ins' },
  { id: 'miner', name: 'Block miner', icon: '⛏️', how: 'Mine a block in the Blockchain Lab' },
  { id: 'guided-1', name: 'Lab rat', icon: '🧪', how: 'Finish a guided lab' },
  { id: 'guided-all', name: 'Chart reader', icon: '🔭', how: 'Score 70 or more in every guided lab' },
  { id: 'streak-7', name: 'Week streak', icon: '🔥', how: 'Learn on 7 days in a row' },
];

/** Check progress-based badges. Returns names of newly earned badges. */
export function checkProgressBadges(): string[] {
  const s = getState();
  const earned: string[] = [];
  const give = (id: string) => {
    if (awardBadge(id)) earned.push(BADGES.find((b) => b.id === id)?.name ?? id);
  };
  const done = Object.keys(s.lessons);
  if (done.length >= 1) give('first-step');
  if (done.length >= 10) give('scholar-10');
  if (done.length >= 40) give('scholar-40');
  if (Object.values(s.lessons).some((l) => l.score === 100)) give('perfect');
  for (const t of TRACKS) {
    if (t.lessons.every((l) => s.lessons[l.id])) {
      give('track-done');
      if (t.id === 'risk') give('risk-master');
    }
  }
  if (s.profile) give('profiled');
  if (Object.keys(s.guided).length >= 1) give('guided-1');
  if (MISSIONS.every((m) => (s.guided[m.id] ?? 0) >= 70)) give('guided-all');
  if (s.journal.length >= 10) give('journal-10');
  if (s.checkins.length >= 7) give('checkin-7');
  return earned;
}
