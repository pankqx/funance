# Ticklore

**Learn markets, tick by tick.** A free web app that takes total beginners to experienced traders from the basics to master level on the Indian stock market, trading, risk, psychology, futures and options, Bitcoin, crypto and market technology.

> Education only. Ticklore is not a SEBI-registered investment adviser or research analyst and gives no buy/sell recommendations. Every chart and price in the app is simulated.

## What is inside

| Part | What it does |
|---|---|
| **Personal plan** | A 5-step profile (experience, goals, money situation, temperament, time) plus a 6-question placement quiz. Produces a level, a persona, a 0–100 trading-readiness score, safety-first steps, personal risk rules sized to the learner's capital, a 4-phase roadmap with weeks, a daily routine and milestones. |
| **Curriculum** | 12 tracks, 85 lessons taught from zero (including the 8-lesson "Your First Trade, Step by Step" track), quizzes after every lesson, glossary of 84 terms, dated rule-update log. |
| **Interactive widgets** | 19 in-lesson widgets: compounding, inflation, SIP vs lump sum, emergency fund, trading costs, P/E, candle builder, live indicator charts, pattern gallery, order book, position sizer, loss recovery, 1,000-trader edge simulator, leverage, option payoff, bias trainer, SHA-256, mining, Bitcoin halving. |
| **Diagrams** | Every lesson has at least one animated, clickable flowchart, a step-by-step diagram with candle, line or bar pictures, and a quick check. |
| **8 guided labs** | Chart-reading virtual labs with a goal, tasks on a simulated chart (click candles and prices), hints, instant checks and a score: candles, trend structure, support and resistance, volume, moving averages, RSI and divergence, planning a trade, double top. |
| **8 open labs** | Replay trading (bar-by-bar paper trading with next-open fills, gaps, stops, targets, R-multiples, report card), Chart & indicator lab (15 indicators, 6 instruments, 6 regimes, draw levels), Strategy backtester (6 strategies, costs, ATR stops, out-of-sample check), Risk lab, Options strategy lab (multi-leg Black-Scholes, Greeks, IV crush), Pattern trainer, Blockchain lab (real SHA-256 chain you can tamper with), Money lab. |
| **Mindset hub** | Daily check-in with a traffic-light verdict, editable trading rules, trading journal with P&L by emotion and by rule-following, replay history, bias trainer. |
| **Progress** | XP, 7 levels, streaks, 17 badges, notes per lesson, backup/restore/delete of all data. |

### Tracks

1. Money Foundations · 2. How the Indian Stock Market Works · 3. Reading Charts · 4. Risk Management · 5. Indicators · 6. Trader Mindset & Psychology · 7. Trading Strategies & Playbooks · 8. Fundamental Analysis · 9. Bitcoin, Crypto & Blockchain · 10. Futures & Options · 11. Market Technology, Algos & AI

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 37 unit, render and flow tests
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
```

The build is a static site with relative paths and hash routing, so `dist/` works on GitHub Pages or any static host with no server.

## How it is built

- Vite + React 19 + TypeScript, react-router (hash routing). No other runtime dependencies.
- Charts are drawn by Ticklore's own canvas engine (`src/components/CandleChart.tsx`).
- All market data comes from a seeded simulator (`src/lib/market.ts`): fictional instruments and market regimes (bull, bear, range, crash and recovery, bubble and bust).
- Indicators (`src/lib/indicators.ts`), backtester with next-bar execution (`src/lib/backtest.ts`), Black-Scholes and payoffs (`src/lib/options.ts`), Monte Carlo risk of ruin (`src/lib/montecarlo.ts`), plan engine (`src/lib/plan.ts`).
- Lessons are plain TypeScript data in `src/content/lessons/`. Update a fact there, then add a line to `src/content/updates.ts` and change `CONTENT_CHECKED` in `src/content/index.ts`.
- Each lesson has an optional `access` field (`free` / `pro`) and the stored state has a `tier` field, so a paid tier can be added later without changing saved data. Everything is free today.

## Privacy and security

No accounts, no analytics, no network requests. Everything a learner does is stored in their own browser. See [SECURITY.md](SECURITY.md).

## Regulatory notes (last checked 24 December 2026)

- Lessons teach concepts, never recommend securities.
- Labs use only simulated prices, which keeps them clear of SEBI's 30-day lag rule for price data in educational material (effective 1 July 2026).
- Tax, STT and F&O rules shown in lessons carry the date they were checked.
