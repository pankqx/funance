import { Link } from 'react-router-dom';
import { MISSIONS } from '../lib/guided';
import { useApp } from '../lib/store';

export const LABS = [
  { id: 'replay', name: 'Replay Trading Lab', icon: '▶', color: '#4a8ae6', blurb: 'Paper trade a hidden simulated market bar by bar. Buy, short, set stops and targets, size by risk, and get a full performance report.' },
  { id: 'chart', name: 'Chart & Indicator Lab', icon: '∿', color: '#a78bfa', blurb: 'Every indicator from the course on six simulated instruments and six market regimes, with plain-English explanations.' },
  { id: 'backtest', name: 'Strategy Backtester', icon: '⚙', color: '#f97316', blurb: 'Test trend and mean-reversion strategies with costs and stops, then check for overfitting on an unseen market.' },
  { id: 'risk', name: 'Risk Lab', icon: '⛨', color: '#22d3ee', blurb: 'Position sizing, risk-of-ruin simulation with 1,000 traders, and the maths of drawdowns.' },
  { id: 'options', name: 'Options Strategy Lab', icon: 'Δ', color: '#c084fc', blurb: 'Build multi-leg option strategies, see payoffs today and at expiry, and the Greeks for every leg.' },
  { id: 'patterns', name: 'Pattern Trainer', icon: '◩', color: '#f5a524', blurb: 'Rapid-fire quiz: name the pattern on fresh simulated charts. Train your eye until it is instant.' },
  { id: 'blockchain', name: 'Blockchain Lab', icon: '⛓', color: '#eab308', blurb: 'Build a mini blockchain, mine blocks with real SHA-256, then try to tamper with history.' },
  { id: 'money', name: 'Money Lab', icon: '₹', color: '#14b8a6', blurb: 'Compounding, SIPs, inflation, emergency funds, leverage and costs: the calculators every Indian should play with.' },
];

function stars(score: number) {
  return score >= 90 ? 3 : score >= 70 ? 2 : score > 0 ? 1 : 0;
}

export default function Labs() {
  const s = useApp();
  const done = MISSIONS.filter((m) => s.guided[m.id] != null).length;
  return (
    <div>
      <div className="section-head">
        <div>
          <div className="eyebrow">Labs</div>
          <h1>Practise without risking a rupee</h1>
          <p>Start with a guided lab: a goal, clear tasks, hints and a score. Then explore freely in the open labs.</p>
        </div>
      </div>

      <section aria-labelledby="guided-h">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 id="guided-h" style={{ margin: 0 }}>Guided labs <span className="pill">{done} of {MISSIONS.length} done</span></h2>
          <span className="muted" style={{ fontSize: '0.88rem' }}>Like a science virtual lab, for charts</span>
        </div>
        <ol className="mission-path">
          {MISSIONS.map((m, i) => {
            const best = s.guided[m.id];
            return (
              <li key={m.id}>
                <Link to={`/labs/guided/${m.id}`} className={`mission-card${best != null ? ' is-done' : ''}`} style={{ ['--tc' as string]: m.color }}>
                  <span className="mission-n">{i + 1}</span>
                  <span className="mission-body">
                    <strong>{m.title}</strong>
                    <small>{m.skill} · {m.level} · {m.minutes} min · {m.tasks.length} tasks</small>
                  </span>
                  <span className="mission-best" aria-label={best != null ? `Best score ${best}` : 'Not started'}>
                    {best != null ? <><span className="stars">{[0, 1, 2].map((k) => <span key={k} className={k < stars(best) ? 'on' : ''}>★</span>)}</span>{best}</> : 'Start →'}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="section" aria-labelledby="free-h">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 id="free-h" style={{ margin: 0 }}>Open labs</h2>
          <span className="muted" style={{ fontSize: '0.88rem' }}>All prices are simulated by Ticklore</span>
        </div>
        <div className="cards">
          {LABS.map((l) => (
            <Link key={l.id} to={`/labs/${l.id}`} className="card track-card" style={{ ['--tc' as string]: l.color }}>
              <div className="track-glyph">{l.icon}</div>
              <h3>{l.name}</h3>
              <p>{l.blurb}</p>
              <div className="track-foot"><span>Open lab →</span></div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
