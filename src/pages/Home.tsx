import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { ALL_LESSONS, TRACKS, TOTAL_MINUTES } from '../content';
import { useApp } from '../lib/store';
import CandleChart from '../components/CandleChart';
import { generateSeries, INSTRUMENTS, SCENARIOS } from '../lib/market';
import { buildStudies } from '../lib/studies';
import { LABS } from './Labs';
import { Flow } from '../components/diagrams';
import { MISSIONS } from '../lib/guided';
import { n } from '../content/helpers';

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
          <p className="hero-sub">Ticklore takes you from "what is a share?" to options Greeks, Bitcoin mining and a written trading plan, with step-by-step diagrams, guided chart labs and risk-free paper trading built around the Indian market.</p>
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
            <span className="pill">{MISSIONS.length} guided labs</span>
            <span className="pill">{LABS.length} open labs</span>
            <span className="pill">No sign-up</span>
          </div>
        </div>
        <div className="hero-art">
          <CandleChart candles={candles} overlays={st.overlays} height={300} interactive={false} initialCount={140} rightPad={1} ariaLabel="Simulated index chart with moving averages" />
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
            <div className="eyebrow">Your path</div>
            <h2>From knowing nothing to your first real trade</h2>
            <p>Press Walk through to see the road, one step at a time. This is how every lesson works too.</p>
          </div>
        </div>
        <Flow
          title="The Ticklore road"
          nodes={[
            n('s', 'You know nothing yet', 0, 1, 'start', 'Perfect. Every lesson starts from zero and defines every word the first time it appears.'),
            n('b', 'Money and market basics', 1, 1, 'step', 'Inflation, compounding, emergency funds, then how NSE, BSE, SEBI, demat accounts and orders work.'),
            n('c', 'Read charts in guided labs', 2, 1, 'step', 'Candles, trends, support and resistance, volume and indicators, practised in guided labs with hints and a score.'),
            n('r', 'Learn risk before trading', 3, 1, 'step', 'Position sizing, stop-losses, expectancy and drawdowns. This is what keeps the few long-term traders alive.'),
            n('p', 'Paper trade in the Replay Lab', 4, 1, 'step', 'Trade a hidden simulated market bar by bar with your rules. Journal every trade.'),
            n('q', 'Steady on paper for months?', 5, 1, 'decision', 'Be honest. A few lucky weeks prove nothing. Look at 100+ trades and your rule-following.'),
            n('no', 'Stay on paper, fix leaks', 6, 0, 'bad', 'Read your journal, find the repeating mistake, fix one thing at a time. Most learners stay here, and that is fine.'),
            n('yes', 'Start tiny with real money', 6, 2, 'good', 'Use money you can afford to lose, risk 1% or less per trade, and scale up only slowly. Most active traders still lose money.'),
          ]}
          edges={[
            { from: 's', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'r' }, { from: 'r', to: 'p' }, { from: 'p', to: 'q' },
            { from: 'q', to: 'no', label: 'Not yet' }, { from: 'q', to: 'yes', label: 'Yes' },
          ]}
        />
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Guided labs</div>
            <h2>Chart reading, like a science lab</h2>
            <p>Each lab gives you a goal and tasks on a simulated chart. Click candles and prices, get hints, earn a score.</p>
          </div>
          <Link to="/labs" className="btn">All labs →</Link>
        </div>
        <div className="mission-path">
          {MISSIONS.slice(0, 4).map((m, i) => (
            <Link key={m.id} to={`/labs/guided/${m.id}`} className="mission-card" style={{ ['--tc' as string]: m.color }}>
              <span className="mission-n">{i + 1}</span>
              <span className="mission-body"><strong>{m.title}</strong><small>{m.skill} · {m.minutes} min</small></span>
              <span className="mission-best">{s.guided[m.id] != null ? `${s.guided[m.id]}/100` : 'Start →'}</span>
            </Link>
          ))}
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
            <div className="eyebrow">Open labs</div>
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
