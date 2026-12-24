import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NavLink, Route, Routes, useLocation, Link } from 'react-router-dom';
import { levelFor, markActive, setTheme, streak, useApp } from './lib/store';
import Home from './pages/Home';
import Learn from './pages/Learn';
import TrackPage from './pages/TrackPage';
import LessonPage from './pages/LessonPage';
import Labs from './pages/Labs';
import Onboard from './pages/Onboard';
import PlanPage from './pages/PlanPage';
import Mindset from './pages/Mindset';
import Glossary from './pages/Glossary';
import About from './pages/About';
import Me from './pages/Me';
import NotFound from './pages/NotFound';
import { Logo } from './components/Logo';


/** After a new deploy, an open tab may ask for lab files that no longer exist.
 * Reload once to fetch the new version instead of failing. */
function lazyLab(load: () => Promise<{ default: ComponentType }>) {
  return lazy(async () => {
    const key = 'ticklore:chunk-reload';
    const flag = (v?: string | null) => {
      try {
        if (v === undefined) return sessionStorage.getItem(key);
        if (v === null) sessionStorage.removeItem(key);
        else sessionStorage.setItem(key, v);
      } catch { /* storage blocked */ }
      return null;
    };
    try {
      const mod = await load();
      flag(null);
      return mod;
    } catch (err) {
      if (!flag()) {
        flag('1');
        window.location.reload();
        return new Promise<never>(() => {});
      }
      throw err;
    }
  });
}

const ChartLab = lazyLab(() => import('./labs/ChartLab'));
const ReplayLab = lazyLab(() => import('./labs/ReplayLab'));
const BacktestLab = lazyLab(() => import('./labs/BacktestLab'));
const RiskLab = lazyLab(() => import('./labs/RiskLab'));
const OptionsLab = lazyLab(() => import('./labs/OptionsLab'));
const PatternLab = lazyLab(() => import('./labs/PatternLab'));
const BlockchainLab = lazyLab(() => import('./labs/BlockchainLab'));
const MoneyLab = lazyLab(() => import('./labs/MoneyLab'));
const GuidedLab = lazyLab(() => import('./labs/GuidedLab'));

export default function App() {
  const s = useApp();
  const loc = useLocation();
  const lvl = levelFor(s.xp);
  const st = streak(s.activeDays);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', s.theme);
  }, [s.theme]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  useEffect(() => {
    markActive();
  }, []);

  return (
    <div className="app">
      <a href="#main" className="skip" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Ticklore home">
          <Logo />
          <span>Ticklore<small>learn markets, tick by tick</small></span>
        </Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/learn">Learn</NavLink>
          <NavLink to="/labs">Labs</NavLink>
          <NavLink to="/plan">My Plan</NavLink>
          <NavLink to="/mindset">Mindset</NavLink>
          <NavLink to="/glossary">Glossary</NavLink>
        </nav>
        <div className="top-right">
          <Link to="/me" className="xp-pill" title={`${s.xp} XP · ${st}-day streak`}>
            <span className="lvl">{lvl.name}</span>
            <span className="xp-text">{s.xp} XP</span>
            <span aria-label={`${st} day streak`}>🔥{st}</span>
          </Link>
          <button className="icon-btn" type="button" aria-label={s.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(s.theme === 'dark' ? 'light' : 'dark')}>
            {s.theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <ErrorBoundary resetKey={loc.pathname}>
        <Suspense fallback={<p className="muted">Loading the lab…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/learn/:trackId" element={<TrackPage />} />
            <Route path="/lesson/:lessonId" element={<LessonPage />} />
            <Route path="/labs" element={<Labs />} />
            <Route path="/labs/chart" element={<ChartLab />} />
            <Route path="/labs/replay" element={<ReplayLab />} />
            <Route path="/labs/backtest" element={<BacktestLab />} />
            <Route path="/labs/risk" element={<RiskLab />} />
            <Route path="/labs/options" element={<OptionsLab />} />
            <Route path="/labs/patterns" element={<PatternLab />} />
            <Route path="/labs/blockchain" element={<BlockchainLab />} />
            <Route path="/labs/money" element={<MoneyLab />} />
            <Route path="/labs/guided/:missionId" element={<GuidedLab />} />
            <Route path="/start" element={<Onboard />} />
            <Route path="/plan" element={<PlanPage />} />
            <Route path="/mindset" element={<Mindset />} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/about" element={<About />} />
            <Route path="/me" element={<Me />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <p><strong>Education only.</strong> Ticklore is a learning platform. It is not registered with SEBI as an investment adviser or research analyst, and nothing here is a recommendation to buy or sell any security or crypto asset. All charts and prices in the labs are simulated. Markets carry risk; most active traders lose money.</p>
          <p><Link to="/about">About, disclaimer and rule updates</Link> · <Link to="/glossary">Glossary</Link> · Your progress is stored only in this browser.</p>
        </div>
      </footer>
      <nav className="bottom-nav" aria-label="Main mobile">
        <NavLink to="/" end><span className="ic">⌂</span>Home</NavLink>
        <NavLink to="/learn"><span className="ic">▤</span>Learn</NavLink>
        <NavLink to="/labs"><span className="ic">⚗</span>Labs</NavLink>
        <NavLink to="/plan"><span className="ic">◎</span>Plan</NavLink>
        <NavLink to="/mindset"><span className="ic">◉</span>Mind</NavLink>
      </nav>
    </div>
  );
}
