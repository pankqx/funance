import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import CandleChart, { type HLine, type Marker, type Overlay, type Panel } from '../components/CandleChart';
import { findMission, MISSIONS, taskPoints, type Mission } from '../lib/guided';
import { saveGuided, useApp } from '../lib/store';
import { checkProgressBadges } from '../lib/badges';
import { findLesson } from '../content';
import { num } from '../lib/format';
import NotFound from '../pages/NotFound';

interface TaskState {
  wrong: number;
  hints: number;
  revealed: boolean;
  done: boolean;
}

const fresh = (): TaskState => ({ wrong: 0, hints: 0, revealed: false, done: false });

export function stars(score: number) {
  return score >= 90 ? 3 : score >= 70 ? 2 : score > 0 ? 1 : 0;
}

export function Stars({ n, label }: { n: number; label?: string }) {
  return (
    <span className="stars" aria-label={label ?? `${n} of 3 stars`}>
      {[0, 1, 2].map((k) => <span key={k} className={k < n ? 'on' : ''}>★</span>)}
    </span>
  );
}

export default function GuidedLab() {
  const { missionId = '' } = useParams();
  const m = findMission(missionId);
  if (!m) return <NotFound />;
  return <MissionRun key={m.id} m={m} />;
}

function MissionRun({ m }: { m: Mission }) {
  const x = useMemo(() => m.build(), [m]);
  const app = useApp();
  const [step, setStep] = useState(0);
  const [states, setStates] = useState<TaskState[]>(() => m.tasks.map(fresh));
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const [picks, setPicks] = useState<Marker[]>([]);
  const [lines, setLines] = useState<HLine[]>([]);
  const [numIn, setNumIn] = useState('');
  const [finished, setFinished] = useState<{ score: number; best: boolean; badges: string[] } | null>(null);

  const task = m.tasks[step];
  const ts = states[step];
  const last = step === m.tasks.length - 1;

  const overlays: Overlay[] = [];
  if (m.overlays?.includes('ema20') && x.ema20) overlays.push({ values: x.ema20, color: '#4a8ae6', label: 'EMA 20', width: 2 });
  if (m.overlays?.includes('ema50') && x.ema50) overlays.push({ values: x.ema50, color: '#f5a524', label: 'EMA 50', width: 2 });
  const panels: Panel[] = m.rsiPanel && x.rsi14 ? [{ label: 'RSI 14', range: [0, 100], levels: [30, 70], height: 110, lines: [{ values: x.rsi14, color: '#a78bfa', label: 'RSI' }] }] : [];

  const update = (patch: Partial<TaskState>) => setStates((all) => all.map((s, k) => (k === step ? { ...s, ...patch } : s)));

  const solve = (text: string) => {
    update({ done: true });
    setFlash({ ok: true, text });
  };
  const miss = (text: string) => {
    update({ wrong: ts.wrong + 1 });
    setFlash({ ok: false, text });
  };

  const onPick = (i: number, price: number) => {
    if (!task || ts.done) return;
    if (task.type === 'pick-candle') {
      if (task.check(i, x)) {
        setPicks((p) => [...p.filter((mk) => mk.kind !== 'stop'), { i, price: x.c[i].h, kind: 'exit', label: '✓' }]);
        solve('Correct.');
      } else {
        setPicks((p) => [...p.filter((mk) => mk.kind !== 'stop'), { i, price: x.c[i].h, kind: 'stop', label: '✗' }]);
        miss(`Not that one (day ${i + 1}). Look again.`);
      }
    } else if (task.type === 'pick-price') {
      if (task.check(price, x)) {
        setLines((l) => [...l.filter((h) => h.label !== 'your pick'), { price, color: '#f5a524', label: task.label }]);
        solve(`Correct, around ₹${num(price, 0)}.`);
      } else {
        setLines((l) => [...l.filter((h) => h.label !== 'your pick'), { price, color: '#f97316', label: 'your pick' }]);
        miss(`₹${num(price, 0)} is not quite it. Try another price.`);
      }
    }
  };

  const reveal = () => {
    if (!task) return;
    update({ revealed: true, done: true });
    if (task.type === 'pick-candle') {
      const a = task.answer(x);
      setPicks((p) => [...p.filter((mk) => mk.kind !== 'stop'), { i: a, price: x.c[a].h, kind: 'exit', label: 'here' }]);
    } else if (task.type === 'pick-price') {
      const a = task.answer(x);
      setLines((l) => [...l.filter((h) => h.label !== 'your pick'), { price: a, color: '#f5a524', label: task.label }]);
    }
    setFlash({ ok: true, text: 'Here is the answer.' });
  };

  const next = () => {
    setFlash(null);
    setNumIn('');
    setPicks((p) => p.filter((mk) => mk.kind !== 'stop'));
    if (!last) {
      setStep(step + 1);
      return;
    }
    const pts = states.map((s) => taskPoints(s.wrong, s.hints, s.revealed));
    const score = Math.round(pts.reduce((a, b) => a + b, 0) / pts.length);
    const best = saveGuided(m.id, score);
    setFinished({ score, best, badges: checkProgressBadges() });
  };

  const restart = () => {
    setStep(0);
    setStates(m.tasks.map(fresh));
    setPicks([]);
    setLines([]);
    setFlash(null);
    setNumIn('');
    setFinished(null);
  };

  const lesson = m.lesson ? findLesson(m.lesson) : undefined;
  const idx = MISSIONS.findIndex((mm) => mm.id === m.id);
  const nextMission = MISSIONS[idx + 1];
  const prevBest = app.guided[m.id];

  return (
    <div className="guided">
      <Link to="/labs" className="muted">← All labs</Link>
      <div className="lab-head" style={{ marginTop: 8 }}>
        <div>
          <div className="eyebrow" style={{ color: m.color }}>Guided lab · {m.skill}</div>
          <h1 style={{ marginBottom: 4 }}>{m.title}</h1>
          <p className="muted" style={{ maxWidth: 760, margin: 0 }}><strong style={{ color: 'var(--text)' }}>Goal:</strong> {m.goal}</p>
        </div>
        {prevBest != null && <div className="pill">Best {prevBest} · <Stars n={stars(prevBest)} /></div>}
      </div>

      <div className="lab-grid">
        <div className="card chart-card">
          <CandleChart candles={x.c} overlays={overlays} panels={panels} markers={picks} hlines={lines} height={340} initialCount={x.c.length} rightPad={2} onPick={onPick} ariaLabel={`Simulated chart for the ${m.title} lab`} />
          <div className="legend" style={{ marginTop: 8 }}>
            {overlays.map((o) => <span key={o.label}><i style={{ background: o.color }} />{o.label}</span>)}
            <span>Hover for prices · tap or click the chart to answer</span>
          </div>
        </div>

        <aside className="side">
          {finished ? (
            <div className="card mission-done">
              <div className="eyebrow">Lab complete</div>
              <div className="mission-score">{finished.score}<small>/100</small></div>
              <Stars n={stars(finished.score)} />
              {finished.best && <p className="tag-up" style={{ margin: '6px 0 0' }}>New best score</p>}
              {finished.badges.length > 0 && <p>Badge earned: {finished.badges.join(', ')}</p>}
              <p className="muted" style={{ marginTop: 10 }}>{m.wrap}</p>
              <div className="row" style={{ marginTop: 10 }}>
                <button type="button" className="btn" onClick={restart}>Try again</button>
                {nextMission && <Link className="btn primary" to={`/labs/guided/${nextMission.id}`}>Next lab →</Link>}
              </div>
              {lesson && <p style={{ marginTop: 12, fontSize: '0.9rem' }}>Go deeper: <Link to={`/lesson/${lesson.lesson.id}`}>{lesson.lesson.title}</Link></p>}
            </div>
          ) : (
            <div className="card mission">
              <ol className="mission-steps" aria-label="Tasks">
                {m.tasks.map((_, k) => (
                  <li key={k} className={k === step ? 'on' : states[k].done ? 'done' : ''}>{k + 1}</li>
                ))}
              </ol>
              <div className="mission-count">Task {step + 1} of {m.tasks.length}</div>
              <p className="mission-prompt">{task.prompt}</p>

              {task.type === 'choose' && (
                <div className="quiz-opts">
                  {task.options.map((o, k) => (
                    <button
                      key={k}
                      type="button"
                      className={`opt${ts.done && k === task.correct ? ' right' : ''}`}
                      disabled={ts.done}
                      onClick={() => (k === task.correct ? solve('Correct.') : miss('Not quite. Read the chart again.'))}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              )}

              {task.type === 'number' && (
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = Number(numIn);
                    if (!Number.isFinite(v) || numIn.trim() === '') return;
                    if (Math.abs(v - task.correct) <= (task.tol ?? 0)) solve('Correct.');
                    else miss(`${v} is not right. Check the maths.`);
                  }}
                >
                  <input type="number" inputMode="numeric" aria-label={`Answer in ${task.unit}`} value={numIn} disabled={ts.done} onChange={(e) => setNumIn(e.target.value)} style={{ maxWidth: 140 }} />
                  <span className="muted">{task.unit}</span>
                  <button className="btn" type="submit" disabled={ts.done}>Check</button>
                </form>
              )}

              {(task.type === 'pick-candle' || task.type === 'pick-price') && !ts.done && (
                <p className="mission-howto">{task.type === 'pick-candle' ? 'Click a candle on the chart.' : 'Click on the chart at the price you choose.'}</p>
              )}

              {flash && <div className={`banner ${flash.ok ? 'ok' : 'warn'}`} role="status" style={{ marginTop: 10 }}>{flash.text}</div>}
              {ts.done && <p className="mission-explain">{task.explain}</p>}
              {!ts.done && ts.hints > 0 && <p className="mission-hint">Hint: {task.hint}</p>}

              <div className="row" style={{ marginTop: 12 }}>
                {ts.done ? (
                  <button type="button" className="btn primary" onClick={next}>{last ? 'See my score' : 'Next task →'}</button>
                ) : (
                  <>
                    <button type="button" className="btn small ghost" disabled={ts.hints > 0} onClick={() => update({ hints: 1 })}>Show a hint</button>
                    {ts.wrong >= 2 && <button type="button" className="btn small ghost" onClick={reveal}>Show the answer</button>}
                  </>
                )}
              </div>
              <p className="muted" style={{ fontSize: '0.78rem', margin: '12px 0 0' }}>Each task is worth up to 100 points. Wrong tries and hints cost a few.</p>
            </div>
          )}
        </aside>
      </div>
      <p className="muted" style={{ fontSize: '0.8rem', marginTop: 20 }}>All prices in this lab are simulated by Ticklore and do not represent any real security. Education only, not investment advice.</p>
    </div>
  );
}
