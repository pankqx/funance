import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { ALL_LESSONS, TRACKS, TOTAL_MINUTES } from '../content';
import { useApp } from '../lib/store';
import CandleChart from '../components/CandleChart';
import { generateSeries, INSTRUMENTS, SCENARIOS } from '../lib/market';
import { buildStudies } from '../lib/studies';
import { LABS } from './Labs';

function HeroCandles() {
  const bars = [
    [40, 70, 30, 60], [60, 72, 52, 55], [55, 80, 50, 78], [78, 95, 74, 90], [90, 92, 70, 74], [74, 86, 66, 84], [84, 110, 82, 106], [106, 112, 96, 100], [100, 124, 98, 120], [120, 140, 116, 136],
  ];
  return (
    <svg viewBox="0 0 300 160" className="anim-candles" role="img" aria-label="Animated candlesticks">
      {bars.map(([o, h, l, c], i) => {
        const x = 18 + i * 28;
        const y = (v: number) => 150 - v;
        const up = c >= o;
        return (
          <g key={i} style={{ animationDelay: `${i * 0.08}s` }}>
            <line x1={x} x2={x} y1={y(h)} y2={y(l)} stroke={up ? 'var(--up)' : 'var(--down)'} strokeWidth="2" style={{ animationDelay: `${i * 0.08}s` }} />
            <rect x={x - 8} width="16" y={y(Math.max(o, c))} height={Math.max(2, Math.abs(c - o))} fill={up ? 'var(--up)' : 'var(--down)'} rx="2" style={{ animationDelay: `${i * 0.08}s` }} />
          </g>
        );
      })}
    </svg>
  );
}

export default function Home() {
  const s = useApp();
  const done = Object.keys(s.lessons).length;
  const candles = useMemo(() => generateSeries(INSTRUMENTS[0], SCENARIOS[1], 42).slice(-140), []);
  const st = useMemo(() => buildStudies(candles, ['ema21', 'sma50']), [candles]);
  const next = ALL_LESSONS.find((x) => !s.lessons[x.lesson.id]);

  return (
    <div>
      <section className="hero">
        <div>
          <div className="eyebrow">Free · Indian markets · zero to master</div>
          <h1>Learn markets the way traders do: <em>by doing.</em></h1>
          <p className="hero-sub">Ticklore takes you from "what is a share?" to options Greeks, Bitcoin mining and a written trading plan, with interactive lessons, chart labs and risk-free paper trading built around the Indian market.</p>
          <div className="row" style={{ marginTop: 18 }}>
            {s.profile ? (
              <Link to="/plan" className="btn primary big">Open my plan →</Link>
            ) : (
              <Link to="/start" className="btn primary big">Build my learning plan →</Link>
            )}
            {next && <Link to={`/lesson/${next.lesson.id}`} className="btn big">{done ? 'Continue learning' : 'Start the first lesson'}</Link>}
          </div>
          <div className="hero-badges">
            <span className="pill">{TRACKS.length} tracks</span>
            <span className="pill">{ALL_LESSONS.length} lessons</span>
            <span className="pill">{Math.round(TOTAL_MINUTES / 60)}+ hours</span>
            <span className="pill">8 labs</span>
            <span className="pill">No sign-up</span>
          </div>
        </div>
        <div className="hero-art">
          <HeroCandles />
          <CandleChart candles={candles} overlays={st.overlays} height={200} interactive={false} initialCount={140} rightPad={1} ariaLabel="Simulated index chart with moving averages" />
          <p className="muted" style={{ fontSize: '0.78rem', margin: '6px 4px 0' }}>Simulated index with 21 EMA and 50 SMA. Every chart in Ticklore is simulated.</p>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-inner">
          {[...Array(2)].flatMap((_, k) =>
            ['Risk 1%, not 10%', 'Stop first, size second', 'The trend is your friend', 'Expectancy > win rate', 'Not your keys, not your coins', 'Journal every trade', 'Cut losses, let winners run', 'No tips, no FOMO', 'Process over outcome', 'Compounding needs time'].map((t, i) => (
              <span key={`${k}-${i}`}>◆ {t}</span>
            )),
          )}
        </div>
      </div>

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">How it works</div>
            <h2>Four steps, from curious to confident</h2>
          </div>
        </div>
        <div className="cards">
          <div className="card feature"><span className="ic">🧭</span><h3>1 · Tell us about you</h3><p className="muted">A 3-minute profile: goals, experience, money situation, time and a short placement quiz.</p></div>
          <div className="card feature"><span className="ic">🗺️</span><h3>2 · Get your plan</h3><p className="muted">A phase-by-phase learning plan, a readiness score, personal risk rules and a daily routine.</p></div>
          <div className="card feature"><span className="ic">🧪</span><h3>3 · Learn by playing</h3><p className="muted">Every lesson has live widgets. Labs let you read charts, backtest, paper trade and mine a block.</p></div>
          <div className="card feature"><span className="ic">🧘</span><h3>4 · Build the mindset</h3><p className="muted">Daily check-ins, a trading journal and rules that protect you from your own biases.</p></div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Curriculum</div>
            <h2>Everything a trader and investor should know</h2>
          </div>
          <Link to="/learn" className="btn">All tracks →</Link>
        </div>
        <div className="cards">
          {TRACKS.slice(0, 6).map((t) => {
            const d = t.lessons.filter((l) => s.lessons[l.id]).length;
            return (
              <Link key={t.id} to={`/learn/${t.id}`} className="card track-card" style={{ ['--tc' as string]: t.color }}>
                <div className="track-glyph">{t.glyph}</div>
                <h3>{t.title}</h3>
                <p>{t.blurb}</p>
                <div className="progress"><span style={{ width: `${(d / t.lessons.length) * 100}%` }} /></div>
                <div className="track-foot"><span className={`pill lvl-${t.level.split(' ')[0]}`}>{t.level}</span><span>{d}/{t.lessons.length} lessons</span></div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Labs</div>
            <h2>Practise with zero risk</h2>
            <p>Simulated markets, real skills. Nothing here can lose you a rupee.</p>
          </div>
          <Link to="/labs" className="btn">All labs →</Link>
        </div>
        <div className="cards">
          {LABS.slice(0, 4).map((l) => (
            <Link key={l.id} to={`/labs/${l.id}`} className="card track-card" style={{ ['--tc' as string]: l.color }}>
              <div className="track-glyph">{l.icon}</div>
              <h3>{l.name}</h3>
              <p>{l.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section card">
        <h2>Our promise</h2>
        <ul>
          <li><strong>No tips, ever.</strong> We teach how markets work and how to think, never what to buy.</li>
          <li><strong>Honest about the odds.</strong> Most active traders lose money; we show you the data and the habits of the few who last.</li>
          <li><strong>Indian context.</strong> SEBI rules, NSE/BSE mechanics, Indian tax, rupee examples.</li>
          <li><strong>Kept current.</strong> Every rule-based lesson shows when it was last checked, and the <Link to="/about">updates log</Link> lists every change.</li>
          <li><strong>Private.</strong> No account, no tracking; your progress lives only in your browser.</li>
        </ul>
      </section>
    </div>
  );
}
