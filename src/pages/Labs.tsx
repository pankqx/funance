import { Link } from 'react-router-dom';

export const LABS = [
  { id: 'replay', name: 'Replay Trading Lab', icon: '▶', color: '#22c55e', blurb: 'Paper trade a hidden simulated market bar by bar. Buy, short, set stops and targets, size by risk, and get a full performance report.' },
  { id: 'chart', name: 'Chart & Indicator Lab', icon: '∿', color: '#8b5cf6', blurb: 'Every indicator from the course on six simulated instruments and six market regimes, with plain-English explanations.' },
  { id: 'backtest', name: 'Strategy Backtester', icon: '⚙', color: '#f97316', blurb: 'Test trend and mean-reversion strategies with costs and stops, then check for overfitting on an unseen market.' },
  { id: 'risk', name: 'Risk Lab', icon: '⛨', color: '#ef4444', blurb: 'Position sizing, risk-of-ruin simulation with 1,000 traders, and the maths of drawdowns.' },
  { id: 'options', name: 'Options Strategy Lab', icon: 'Δ', color: '#a855f7', blurb: 'Build multi-leg option strategies, see payoffs today and at expiry, and the Greeks for every leg.' },
  { id: 'patterns', name: 'Pattern Trainer', icon: '◩', color: '#f59e0b', blurb: 'Rapid-fire quiz: name the pattern on fresh simulated charts. Train your eye until it is instant.' },
  { id: 'blockchain', name: 'Blockchain Lab', icon: '⛓', color: '#eab308', blurb: 'Build a mini blockchain, mine blocks with real SHA-256, then try to tamper with history.' },
  { id: 'money', name: 'Money Lab', icon: '₹', color: '#14b8a6', blurb: 'Compounding, SIPs, inflation, emergency funds, leverage and costs: the calculators every Indian should play with.' },
];

export default function Labs() {
  return (
    <div>
      <div className="section-head">
        <div>
          <div className="eyebrow">Labs</div>
          <h1>Practise without risking a rupee</h1>
          <p>All prices are simulated by Ticklore. Fictional instruments, realistic behaviour, real skills.</p>
        </div>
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
    </div>
  );
}
