import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { computePlan } from '../lib/plan';
import { setRules, useApp } from '../lib/store';
import { LABS } from './Labs';

function Gauge({ value }: { value: number }) {
  const r = 56;
  const c = 2 * Math.PI * r;
  const col = value >= 60 ? 'var(--up)' : value >= 35 ? 'var(--accent)' : 'var(--down)';
  return (
    <svg className="gauge" viewBox="0 0 140 140" role="img" aria-label={`Trading readiness ${value} out of 100`}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="var(--card2)" strokeWidth="12" />
      <circle cx="70" cy="70" r={r} fill="none" stroke={col} strokeWidth="12" strokeDasharray={`${(value / 100) * c} ${c}`} strokeLinecap="round" transform="rotate(-90 70 70)" style={{ transition: 'stroke-dasharray 0.8s ease' }} />
      <text x="70" y="70" textAnchor="middle" fontSize="30" fontWeight="800" fill="var(--text)">{value}</text>
      <text x="70" y="92" textAnchor="middle" fontSize="11" fill="var(--muted)">readiness</text>
    </svg>
  );
}

export default function PlanPage() {
  const s = useApp();
  const plan = useMemo(() => (s.profile ? computePlan(s.profile) : null), [s.profile]);
  if (!s.profile || !plan) {
    return (
      <div className="card wizard" style={{ textAlign: 'center' }}>
        <h1>Your personal plan</h1>
        <p className="muted">Answer a few questions about your goals, experience, money situation and time. Ticklore turns them into a phase-by-phase plan, personal risk rules and a daily routine.</p>
        <Link to="/start" className="btn primary big">Build my plan (3 minutes) →</Link>
      </div>
    );
  }
  const p = s.profile;
  const lessonsDone = (ids: string[]) => ids.filter((id) => s.lessons[id]).length;
  const tradesInReplay = s.journal.filter((j) => j.source === 'replay').length;
  const milestoneDone = [
    lessonsDone(plan.phases[0].tracks.flatMap((t) => t.lessons.map((l) => l.id))) === plan.phases[0].tracks.reduce((a, t) => a + t.lessons.length, 0),
    s.replays.length > 0,
    tradesInReplay >= 20,
    tradesInReplay >= 30,
    !!s.lessons['s-trading-plan'],
    s.badges.includes('backtester'),
    false,
  ];

  return (
    <div>
      <div className="card plan-hero">
        <div>
          <div className="eyebrow">{p.nickname ? `${p.nickname}'s plan` : 'Your plan'} · {plan.level}</div>
          <h1 style={{ margin: '4px 0 6px' }}>{plan.persona}</h1>
          <p className="lesson-summary" style={{ margin: 0 }}>{plan.personaWhy}</p>
          <div className="row" style={{ marginTop: 14 }}>
            <Link to="/start" className="btn ghost">Edit my answers</Link>
            <span className="muted">About {plan.weeklyHours} hours a week</span>
          </div>
        </div>
        <Gauge value={plan.readiness} />
      </div>

      <div className="grid2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>Your readiness to trade real money</h3>
          <ul className="check-list">{plan.readinessNotes.map((n, i) => <li key={i} className={n.ok ? 'ok' : 'no'}>{n.text}</li>)}</ul>
          <div className={`banner ${plan.liveTradingAllowed ? 'ok' : 'warn'}`}>
            {plan.liveTradingAllowed ? 'You can consider small live trades after Phase 3, once your paper results meet the milestones below.' : 'Learn and paper trade for now. Real-money trading should wait until the red items above are fixed and your score passes 60.'}
          </div>
        </div>
        <div className="card">
          <h3>Your personal risk rules</h3>
          <table className="tbl"><tbody>{plan.rules.map((r) => <tr key={r.label}><td><strong>{r.label}</strong></td><td>{r.value}</td></tr>)}</tbody></table>
          <p className="muted" style={{ fontSize: '0.88rem', marginTop: 10 }}>{plan.capitalNote}</p>
          <button className="btn" type="button" onClick={() => setRules(plan.rules.map((r) => `${r.label}: ${r.value}.`))}>Use these as my rules in Mindset</button>
        </div>
      </div>

      {plan.safetyFirst.length > 0 && (
        <div className="card" style={{ marginTop: 16, borderColor: 'color-mix(in srgb, var(--down) 40%, transparent)' }}>
          <h3>Do these first</h3>
          <ol>{plan.safetyFirst.map((x) => <li key={x}>{x}</li>)}</ol>
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Your roadmap</h2>
        {plan.phases.map((ph) => (
          <div className="phase" key={ph.name}>
            <div className="row-between"><h3>{ph.name}</h3><span className="pill">{ph.weeks}</span></div>
            <p className="muted" style={{ margin: '0 0 8px' }}>{ph.goal}</p>
            <div className="cards">
              {ph.tracks.map((t) => {
                const d = lessonsDone(t.lessons.map((l) => l.id));
                const next = t.lessons.find((l) => !s.lessons[l.id]);
                return (
                  <Link key={t.id} to={next ? `/lesson/${next.id}` : `/learn/${t.id}`} className="card track-card" style={{ ['--tc' as string]: t.color, padding: 14 }}>
                    <div className="row"><div className="track-glyph" style={{ width: 36, height: 36, fontSize: '1.1rem' }}>{t.glyph}</div><strong>{t.title}</strong></div>
                    <div className="progress"><span style={{ width: `${(d / t.lessons.length) * 100}%` }} /></div>
                    <div className="track-foot"><span>{d}/{t.lessons.length} lessons</span><span>{next ? 'Continue →' : 'Done ✓'}</span></div>
                  </Link>
                );
              })}
            </div>
            <p style={{ margin: '10px 0 4px' }}><strong>Practise:</strong> {ph.labs.map((l, i) => { const lab = LABS.find((x) => x.id === l.id); return <span key={l.id}>{i ? ' · ' : ''}<Link to={`/labs/${l.id}`}>{lab?.name}</Link> <span className="muted">({l.why})</span></span>; })}</p>
            <p className="muted" style={{ margin: 0 }}><strong>Move on when:</strong> {ph.exit}</p>
          </div>
        ))}
      </div>

      <div className="grid2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>Your daily routine</h3>
          <ul>{plan.routine.map((r) => <li key={r}>{r}</li>)}</ul>
          <h3>Your mindset focus</h3>
          <p>{plan.mindsetFocus}</p>
          <Link to="/mindset" className="btn">Open the Mindset hub</Link>
        </div>
        <div className="card">
          <h3>Milestones</h3>
          <ul className="check-list">{plan.milestones.map((m, i) => <li key={m} className={milestoneDone[i] ? 'done' : 'todo'}>{m}</li>)}</ul>
        </div>
      </div>
      <p className="muted" style={{ fontSize: '0.82rem', marginTop: 16 }}>This plan is an educational guide generated from your answers, not financial advice. For decisions about your own money, consider a SEBI-registered investment adviser.</p>
    </div>
  );
}
