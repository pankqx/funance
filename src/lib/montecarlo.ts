import { mulberry32 } from './rng';

/**
 * Simulate many traders who all follow the same rules: win rate, reward:risk,
 * risk per trade. Returns sample equity paths plus ruin statistics.
 */
export function simulateTraders(opts: { winRate: number; rr: number; riskPct: number; trades: number; runs: number; ruinPct: number; seed?: number }) {
  const rand = mulberry32(opts.seed ?? 7);
  const paths: number[][] = [];
  let ruined = 0;
  let finals: number[] = [];
  let worstDD = 0;
  for (let r = 0; r < opts.runs; r++) {
    let eq = 100;
    let peak = 100;
    let mdd = 0;
    let dead = false;
    const path = [eq];
    for (let t = 0; t < opts.trades; t++) {
      if (dead) {
        path.push(eq);
        continue;
      }
      const risk = eq * (opts.riskPct / 100);
      eq += rand() < opts.winRate ? risk * opts.rr : -risk;
      peak = Math.max(peak, eq);
      mdd = Math.min(mdd, (eq - peak) / peak);
      if (eq <= 100 * (1 - opts.ruinPct / 100)) {
        dead = true;
        ruined++;
      }
      path.push(eq);
    }
    worstDD = Math.min(worstDD, mdd);
    finals.push(eq);
    if (r < 40) paths.push(path);
  }
  finals = finals.sort((a, b) => a - b);
  const median = finals[Math.floor(finals.length / 2)];
  const expectancyR = opts.winRate * opts.rr - (1 - opts.winRate);
  return { paths, ruinProb: ruined / opts.runs, median, p10: finals[Math.floor(finals.length * 0.1)], p90: finals[Math.floor(finals.length * 0.9)], worstDD: worstDD * 100, expectancyR };
}

/** Longest losing streak you should expect in N trades at a given win rate (rough). */
export function expectedLosingStreak(winRate: number, trades: number): number {
  const q = 1 - winRate;
  if (q <= 0) return 0;
  if (q >= 1) return trades;
  return Math.round(Math.log(trades * winRate) / -Math.log(q));
}
