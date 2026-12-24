import { useMemo, useState } from 'react';
import CandleChart from '../components/CandleChart';
import { PATTERNS, shapedSeries } from '../lib/market';
import { mulberry32 } from '../lib/rng';
import { Stat } from '../components/ui';
import { addXp } from '../lib/store';
import LabShell from './LabShell';

function makeRound(seed: number) {
  const r = mulberry32(seed);
  const answer = PATTERNS[Math.floor(r() * PATTERNS.length)];
  const others = PATTERNS.filter((p) => p.id !== answer.id).sort(() => r() - 0.5).slice(0, 3);
  const options = [answer, ...others].sort(() => r() - 0.5);
  return { answer, options, candles: shapedSeries(answer.points, seed * 13 + 1, 110, 1000, 0.22 + r() * 0.12, 0.005 + r() * 0.004) };
}

export default function PatternLab() {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 100000));
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0, best: 0 });
  const round = useMemo(() => makeRound(seed), [seed]);
  const correct = pick === round.answer.id;

  const choose = (id: string) => {
    if (pick) return;
    setPick(id);
    const ok = id === round.answer.id;
    if (ok) addXp(3);
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1, streak: ok ? s.streak + 1 : 0, best: Math.max(s.best, ok ? s.streak + 1 : 0) }));
  };

  return (
    <LabShell title="Pattern Trainer" intro="A fresh simulated chart each round. Name the pattern. Real charts are messy, so the shapes vary every time, just like the market.">
      <div className="lab-grid">
        <div className="card">
          <CandleChart candles={round.candles} height={300} volume interactive={false} initialCount={110} rightPad={1} ariaLabel="Pattern quiz chart" />
          <div className="choice-grid" style={{ marginTop: 12 }}>
            {round.options.map((o) => (
              <button key={o.id} type="button" className={`choice ${pick ? (o.id === round.answer.id ? 'on' : pick === o.id ? '' : '') : ''}`} onClick={() => choose(o.id)} disabled={!!pick} style={pick && pick === o.id && !correct ? { borderColor: 'var(--down)' } : undefined}>
                <strong>{o.name}</strong>
              </button>
            ))}
          </div>
          {pick && (
            <div className={`banner ${correct ? 'ok' : 'warn'}`} style={{ marginTop: 12 }}>
              <strong>{correct ? 'Correct!' : `It was: ${round.answer.name}.`}</strong> {round.answer.meaning}
            </div>
          )}
          <button className="btn primary" type="button" style={{ marginTop: 12 }} onClick={() => { setSeed((s) => s + 1); setPick(null); }}>Next chart →</button>
        </div>
        <div className="side">
          <div className="card">
            <div className="stats" style={{ margin: 0 }}>
              <Stat label="Score" value={`${score.right}/${score.total}`} tone="accent" />
              <Stat label="Streak" value={score.streak} sub={`best ${score.best}`} />
            </div>
          </div>
          <div className="card">
            <h3>What to look for</h3>
            <ul>
              <li><strong>Trends:</strong> sequence of highs and lows.</li>
              <li><strong>Reversals:</strong> repeated tests of a level, then a break of the middle point.</li>
              <li><strong>Continuations:</strong> a pause (flag, triangle) inside an existing move.</li>
              <li><strong>Volume</strong> often grows on the decisive break.</li>
            </ul>
          </div>
        </div>
      </div>
    </LabShell>
  );
}
