import type { Candle } from './market';
import { closes, ema, rsi, type Series } from './indicators';
import { gauss, mulberry32 } from './rng';

// Guided virtual labs: short chart-reading missions with a goal, tasks,
// hints, instant checks and a score. Every chart is built by hand from
// simulated prices, so each task has one clear, checkable answer.

export interface MissionCtx {
  c: Candle[];
  /** Named facts about the chart, worked out once when it is built. */
  k: Record<string, number>;
  ema20?: Series;
  ema50?: Series;
  rsi14?: Series;
}

interface TaskBase {
  prompt: string;
  hint: string;
  /** Shown once the task is solved (or the answer is revealed). */
  explain: string;
}
export type Task =
  | (TaskBase & { type: 'pick-candle'; check: (i: number, x: MissionCtx) => boolean; answer: (x: MissionCtx) => number })
  | (TaskBase & { type: 'pick-price'; check: (p: number, x: MissionCtx) => boolean; answer: (x: MissionCtx) => number; label: string })
  | (TaskBase & { type: 'choose'; options: string[]; correct: number })
  | (TaskBase & { type: 'number'; unit: string; correct: number; tol?: number });

export interface Mission {
  id: string;
  title: string;
  skill: string;
  level: 'Beginner' | 'Intermediate';
  minutes: number;
  color: string;
  goal: string;
  /** Lesson to read first. */
  lesson?: string;
  overlays?: ('ema20' | 'ema50')[];
  rsiPanel?: boolean;
  build: () => MissionCtx;
  tasks: Task[];
  wrap: string;
}

/** Walk through price anchors: [bars to get there, price]. Returns candles and the bar index of each anchor. */
export function fromAnchors(anchors: [number, number][], seed: number, noise = 0.0035): { c: Candle[]; at: number[] } {
  const rand = mulberry32(seed);
  const c: Candle[] = [];
  const at: number[] = [];
  let prev = anchors[0][1];
  const push = (target: number, exact: boolean) => {
    const o = prev * (1 + gauss(rand) * noise * 0.35);
    const cl = exact ? target : target * (1 + gauss(rand) * noise);
    const h = Math.max(o, cl) * (1 + Math.abs(gauss(rand)) * noise * 0.6 + 0.0008);
    const l = Math.min(o, cl) * (1 - Math.abs(gauss(rand)) * noise * 0.6 - 0.0008);
    const v = Math.round(100_000 * (0.75 + 0.5 * rand()));
    c.push({ o, h, l, c: cl, v });
    prev = cl;
  };
  anchors.forEach(([bars, price], k) => {
    if (k === 0) {
      push(price, true);
      at.push(0);
      return;
    }
    const p0 = prev;
    for (let j = 1; j <= bars; j++) push(p0 + ((price - p0) * j) / bars, j === bars);
    at.push(c.length - 1);
  });
  return { c, at };
}

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const argmax = (idx: number[], f: (i: number) => number) => idx.reduce((best, i) => (f(i) > f(best) ? i : best), idx[0]);
const argmin = (idx: number[], f: (i: number) => number) => idx.reduce((best, i) => (f(i) < f(best) ? i : best), idx[0]);
const near = (p: number, target: number, frac: number) => Math.abs(p - target) <= target * frac;
const body = (k: Candle) => Math.abs(k.c - k.o);
const lowerWick = (k: Candle) => Math.min(k.o, k.c) - k.l;
const firstClose = (c: Candle[], from: number, test: (k: Candle) => boolean) => {
  for (let i = from; i < c.length; i++) if (test(c[i])) return i;
  return -1;
};

/* --------------------------------------------------------------------- */

const candleReading: Mission = {
  id: 'g-candles',
  title: 'Read the candles',
  skill: 'Candle anatomy',
  level: 'Beginner',
  minutes: 5,
  color: '#4a8ae6',
  goal: 'Find the strongest buying candle, a rejection wick and an indecision candle on a real-looking chart.',
  lesson: 'c-candles',
  build: () => {
    const { c } = fromAnchors([[0, 500], [10, 520], [10, 505], [12, 540]], 11);
    const set = (i: number, o: number, h: number, l: number, cl: number) => { c[i] = { o, h, l, c: cl, v: c[i].v }; };
    const p8 = c[7].c;
    set(8, p8, p8 + 5, p8 - 5, p8 + 0.2); // doji
    const p17 = c[16].c;
    set(17, p17 - 1, p17 + 19, p17 - 2, p17 + 17.5); // strong green
    c[17].v = 260_000;
    const p25 = c[24].c;
    set(25, p25, p25 + 2.2, p25 - 15, p25 + 1.6); // hammer
    for (let i = 18; i < c.length; i++) if (i !== 25) { c[i] = { ...c[i], o: c[i].o + 14, h: c[i].h + 14, l: c[i].l + 14, c: c[i].c + 14 }; }
    // keep the hammer in line with its neighbours
    c[25] = { ...c[25], o: c[25].o + 14, h: c[25].h + 14, l: c[25].l + 14, c: c[25].c + 14 };
    const greens = range(0, c.length - 1).filter((i) => c[i].c > c[i].o);
    const big = argmax(greens, (i) => body(c[i]));
    const wick = argmax(range(0, c.length - 1), (i) => lowerWick(c[i]));
    return { c, k: { big, bigBody: body(c[big]), wick, wickLen: lowerWick(c[wick]), doji: 8 } };
  },
  tasks: [
    {
      type: 'pick-candle',
      prompt: 'Click the strongest green candle: the one where buyers won by the widest margin.',
      hint: 'Look for the tallest green body (open to close), not the longest wick.',
      check: (i, x) => x.c[i].c > x.c[i].o && body(x.c[i]) >= x.k.bigBody * 0.9,
      answer: (x) => x.k.big,
      explain: 'A long green body means price opened low and closed near the high. Buyers were in control the whole session. Notice its volume bar is tall too.',
    },
    {
      type: 'pick-candle',
      prompt: 'Now click the candle with the longest lower wick.',
      hint: 'A lower wick is the thin line below the body. Find the one that hangs down the furthest.',
      check: (i, x) => lowerWick(x.c[i]) >= x.k.wickLen * 0.9,
      answer: (x) => x.k.wick,
      explain: 'Price fell a long way during that candle, but closed back near the top. This shape is called a hammer.',
    },
    {
      type: 'choose',
      prompt: 'What does that long lower wick tell you?',
      options: ['Sellers were in full control all day', 'Sellers pushed price down, but buyers pushed it back up before the close', 'The stock will definitely go up tomorrow', 'Nothing happened that day'],
      correct: 1,
      hint: 'Think about where the candle closed compared with its low.',
      explain: 'The wick shows a rejection of lower prices. It is a clue about who won the fight, not a guarantee about tomorrow.',
    },
    {
      type: 'pick-candle',
      prompt: 'Finally, click a doji: a candle that opened and closed at almost the same price.',
      hint: 'A doji looks like a plus sign or a cross: a tiny body with wicks on both sides.',
      check: (i, x) => { const k = x.c[i]; return k.h - k.l > 0 && body(k) <= (k.h - k.l) * 0.12; },
      answer: (x) => x.k.doji,
      explain: 'A doji means buyers and sellers ended the session in a draw. It signals indecision, which matters most after a long move.',
    },
  ],
  wrap: 'You can now read the three most important candle shapes. In the Pattern Trainer you can practise spotting them fast.',
};

/* --------------------------------------------------------------------- */

const trendStructure: Mission = {
  id: 'g-trend',
  title: 'Spot the trend and its break',
  skill: 'Market structure',
  level: 'Beginner',
  minutes: 6,
  color: '#14b8a6',
  goal: 'Read higher highs and higher lows, mark the last higher low, and catch the moment the uptrend breaks.',
  lesson: 'c-trend-structure',
  build: () => {
    const { c, at } = fromAnchors([[0, 400], [6, 430], [4, 418], [6, 452], [4, 440], [7, 478], [4, 465], [6, 492], [5, 476], [4, 484], [5, 455], [5, 446]], 22);
    const top = argmax(range(0, c.length - 1), (i) => c[i].h);
    const hlIdx = argmin(range(at[5], top), (i) => c[i].l);
    const hl = c[hlIdx].l;
    const brk = firstClose(c, top + 1, (k) => k.c < hl);
    return { c, k: { top, topH: c[top].h, hl, hlIdx, brk } };
  },
  tasks: [
    {
      type: 'choose',
      prompt: 'Look at the first two-thirds of the chart. What is the trend?',
      options: ['Uptrend: higher highs and higher lows', 'Downtrend: lower highs and lower lows', 'Sideways range', 'Impossible to tell'],
      correct: 0,
      hint: 'Compare each peak with the one before it, and each dip with the one before it.',
      explain: 'Each rally beats the last high, and each pullback stops above the last low. That staircase is an uptrend.',
    },
    {
      type: 'pick-candle',
      prompt: 'Click the candle that makes the highest high of the whole move.',
      hint: 'Find the very top wick on the chart.',
      check: (i, x) => x.c[i].h >= x.k.topH * 0.996,
      answer: (x) => x.k.top,
      explain: 'This is the final higher high. Nobody knows it is the top while it forms; you only see it afterwards.',
    },
    {
      type: 'pick-price',
      label: 'last higher low',
      prompt: 'Click on the price of the last higher low: the dip just before that top.',
      hint: 'It is the lowest point between the previous peak and the final top.',
      check: (p, x) => near(p, x.k.hl, 0.012),
      answer: (x) => x.k.hl,
      explain: 'Traders watch the last higher low closely. While price stays above it, the uptrend is intact.',
    },
    {
      type: 'pick-candle',
      prompt: 'Click the first candle that closes below that higher low.',
      hint: 'Use the dashed line you just drew. Look for a body (not just a wick) finishing under it.',
      check: (i, x) => i === x.k.brk || i === x.k.brk + 1,
      answer: (x) => x.k.brk,
      explain: 'A close below the last higher low is a break of structure. The staircase of higher lows has failed.',
    },
    {
      type: 'choose',
      prompt: 'What does that break tell a trend follower?',
      options: ['Short the stock with all your capital', 'The uptrend is no longer intact, so protect profits and stop buying dips', 'Nothing, trends never end', 'Buy more because it is cheaper'],
      correct: 1,
      hint: 'A broken structure changes the odds; it does not guarantee a crash.',
      explain: 'A break of structure is a reason to tighten stops or step aside. It is not proof of a new downtrend yet; wait for lower highs too.',
    },
  ],
  wrap: 'Trend reading is the base of almost every strategy. Try it on fresh charts in the Replay Lab.',
};

/* --------------------------------------------------------------------- */

const supportResistance: Mission = {
  id: 'g-levels',
  title: 'Draw support and resistance',
  skill: 'Price levels',
  level: 'Beginner',
  minutes: 6,
  color: '#f5a524',
  goal: 'Mark the floor and ceiling of a range, then catch the breakout and understand the retest.',
  lesson: 'c-support-resistance',
  build: () => {
    const { c, at } = fromAnchors([[0, 1000], [6, 1048], [6, 955], [6, 1046], [6, 952], [6, 1050], [6, 958], [6, 1045], [5, 1000], [4, 1078], [4, 1056], [5, 1102]], 33);
    const lowAt = (j: number) => Math.min(...range(at[j] - 1, at[j] + 1).map((i) => c[i].l));
    const highAt = (j: number) => Math.max(...range(at[j] - 1, at[j] + 1).map((i) => c[i].h));
    const support = (lowAt(2) + lowAt(4) + lowAt(6)) / 3;
    const resistance = (highAt(1) + highAt(3) + highAt(5) + highAt(7)) / 4;
    const brk = firstClose(c, at[7] + 1, (k) => k.c > resistance * 1.004);
    return { c, k: { support, resistance, brk } };
  },
  tasks: [
    {
      type: 'pick-price',
      label: 'support',
      prompt: 'Click on the support level: the floor where price bounced again and again.',
      hint: 'Find the price zone near the bottom that buyers defended three times.',
      check: (p, x) => near(p, x.k.support, 0.012),
      answer: (x) => x.k.support,
      explain: 'Support is a zone, not an exact line. Buyers kept stepping in around here, so each dip stopped.',
    },
    {
      type: 'pick-price',
      label: 'resistance',
      prompt: 'Now click on resistance: the ceiling where rallies kept stalling.',
      hint: 'Look for the zone near the top that price touched four times before breaking.',
      check: (p, x) => near(p, x.k.resistance, 0.012),
      answer: (x) => x.k.resistance,
      explain: 'Sellers kept supplying shares near this level. The more touches, the more traders are watching it.',
    },
    {
      type: 'pick-candle',
      prompt: 'Click the candle that breaks out: the first one to close clearly above resistance.',
      hint: 'Follow price after the last touch of resistance and look for a body finishing above the line.',
      check: (i, x) => i === x.k.brk || i === x.k.brk + 1,
      answer: (x) => x.k.brk,
      explain: 'A close above resistance shows buyers finally absorbed all the supply at that level.',
    },
    {
      type: 'choose',
      prompt: 'After the breakout, price dips back to the old resistance. What often happens there?',
      options: ['It acts as support: old ceiling becomes the new floor', 'It always crashes through', 'Price must return to the old support', 'The stock gets halted'],
      correct: 0,
      hint: 'Look at what the chart did right after the breakout.',
      explain: 'This is called a retest. Many traders who missed the breakout buy here, so the old ceiling often turns into a floor. Often, not always.',
    },
  ],
  wrap: 'Levels give you places to plan entries and stops. Combine them with volume in the next lab.',
};

/* --------------------------------------------------------------------- */

const volumeLab: Mission = {
  id: 'g-volume',
  title: 'Real or fake breakout? Ask volume',
  skill: 'Volume',
  level: 'Intermediate',
  minutes: 5,
  color: '#a78bfa',
  goal: 'Compare a breakout attempt on thin volume with one on heavy volume, and see which one held.',
  lesson: 'c-volume',
  build: () => {
    const { c, at } = fromAnchors([[0, 200], [8, 210], [6, 203], [6, 212], [3, 216.5], [4, 204], [6, 212], [3, 225], [6, 233]], 44);
    for (const i of range(at[3] + 1, at[4] + 1)) c[i].v = Math.round(c[i].v * 0.55);
    for (const i of range(at[6] + 1, at[7])) c[i].v = Math.round(c[i].v * (2.6 + (i - at[6]) * 0.35));
    const all = range(0, c.length - 1);
    const vmax = argmax(all, (i) => c[i].v);
    return { c, k: { vmax, vmaxV: c[vmax].v, fakeAt: at[4], realAt: at[7] } };
  },
  tasks: [
    {
      type: 'pick-candle',
      prompt: 'Click the candle with the highest volume (the tallest bar at the bottom of the chart).',
      hint: 'The faint bars along the bottom are volume. Hover to see the V value.',
      check: (i, x) => x.c[i].v >= x.k.vmaxV * 0.9,
      answer: (x) => x.k.vmax,
      explain: 'The heaviest volume arrives during the second breakout, when big buyers finally commit.',
    },
    {
      type: 'choose',
      prompt: 'Look at the first push above the ₹212 area. Volume was low. What happened next?',
      options: ['It kept rising strongly', 'It failed and fell back into the range', 'Price froze', 'It became a new uptrend at once'],
      correct: 1,
      hint: 'Follow price for a few candles after the first poke above ₹212.',
      explain: 'A breakout without volume often lacks real buyers behind it. It slipped back, trapping anyone who chased it.',
    },
    {
      type: 'choose',
      prompt: 'Why does heavy volume on a breakout matter?',
      options: ['It shows many participants agree on the new price, so the move is more likely to hold', 'Volume guarantees profits', 'High volume always means a top', 'Volume does not matter for stocks'],
      correct: 0,
      hint: 'Volume is the number of shares traded. What does lots of trading at a new price show?',
      explain: 'Volume is conviction. It raises the odds of a real move, but nothing is guaranteed, so a stop is still needed.',
    },
  ],
  wrap: 'Always glance at volume before trusting a breakout. The Chart Lab lets you add OBV and VWAP for more volume clues.',
};

/* --------------------------------------------------------------------- */

const maLab: Mission = {
  id: 'g-averages',
  title: 'Moving averages and the golden cross',
  skill: 'Indicators',
  level: 'Intermediate',
  minutes: 6,
  color: '#22d3ee',
  goal: 'Use the 20 and 50 EMA to read the trend, find the crossover and see why it lags.',
  lesson: 'i-moving-averages',
  overlays: ['ema20', 'ema50'],
  build: () => {
    const { c } = fromAnchors([[0, 300], [22, 262], [8, 268], [10, 250], [28, 318], [8, 309], [14, 336]], 55, 0.006);
    const cl = closes(c);
    const e20 = ema(cl, 20);
    const e50 = ema(cl, 50);
    let cross = -1;
    for (let i = 51; i < c.length; i++) {
      const a = e20[i];
      const b = e50[i];
      const pa = e20[i - 1];
      const pb = e50[i - 1];
      if (a != null && b != null && pa != null && pb != null && a > b && pa <= pb) { cross = i; break; }
    }
    return { c, k: { cross }, ema20: e20, ema50: e50 };
  },
  tasks: [
    {
      type: 'choose',
      prompt: 'In the first half, price sits under both averages and they slope down. What does that say?',
      options: ['Downtrend: sellers in control', 'Strong uptrend', 'A guaranteed bottom', 'Nothing at all'],
      correct: 0,
      hint: 'Price below a falling average means the average buyer of recent weeks is losing money.',
      explain: 'Price under falling averages is the classic picture of a downtrend.',
    },
    {
      type: 'pick-candle',
      prompt: 'Click the candle where the 20 EMA (blue) crosses above the 50 EMA (amber): the golden cross.',
      hint: 'Follow the two lines to the right until the faster blue line climbs over the amber one.',
      check: (i, x) => Math.abs(i - x.k.cross) <= 2,
      answer: (x) => x.k.cross,
      explain: 'The golden cross confirms the trend has turned up. Notice how far price had already risen from the bottom before it appeared: averages lag.',
    },
    {
      type: 'choose',
      prompt: 'After the cross, price pulls back. Where do trend followers often look for a buy?',
      options: ['Near the rising 20 EMA, with a stop below the recent swing low', 'At the old lows', 'Anywhere, it always goes up', 'Only after it falls 50%'],
      correct: 0,
      hint: 'In a healthy uptrend, the fast average often acts like a moving floor.',
      explain: 'Pullbacks to a rising fast average are a common, simple entry idea. The stop goes below structure, not at a random number.',
    },
    {
      type: 'choose',
      prompt: 'Is a golden cross a reliable buy signal on its own?',
      options: ['Yes, always', 'No: it lags, and in sideways markets crosses whipsaw back and forth', 'Only on Fridays', 'Yes, if the stock is cheap'],
      correct: 1,
      hint: 'Think about what an average is made of: past prices.',
      explain: 'Averages describe the past. Use them to define the trend, then plan risk; never as a promise.',
    },
  ],
  wrap: 'Try the crossover strategy on many markets in the Strategy Backtester and see how often it whipsaws.',
};

/* --------------------------------------------------------------------- */

const rsiLab: Mission = {
  id: 'g-rsi',
  title: 'RSI and divergence',
  skill: 'Momentum',
  level: 'Intermediate',
  minutes: 6,
  color: '#f97316',
  goal: 'Read the RSI panel, find when momentum got stretched, and spot a bearish divergence.',
  lesson: 'i-rsi-momentum',
  rsiPanel: true,
  build: () => {
    const { c, at } = fromAnchors([[0, 800], [12, 812], [8, 802], [9, 880], [8, 852], [12, 892], [10, 862]], 66, 0.003);
    const r = rsi(closes(c));
    let over = -1;
    for (let i = 0; i < c.length; i++) { const v = r[i]; if (v != null && v > 70) { over = i; break; } }
    const peak1 = argmax(range(at[2], at[4]), (i) => r[i] ?? 0);
    const peak2 = argmax(range(at[4], at[5] + 1), (i) => r[i] ?? 0);
    return { c, k: { over, r1: r[peak1] ?? 0, r2: r[peak2] ?? 0, h1: c[at[3]].h, h2: c[at[5]].h }, rsi14: r };
  },
  tasks: [
    {
      type: 'pick-candle',
      prompt: 'Click the first candle where RSI (bottom panel) rises above 70.',
      hint: 'Watch the RSI line cross the upper dashed line at 70.',
      check: (i, x) => i >= x.k.over && i <= x.k.over + 2,
      answer: (x) => x.k.over,
      explain: 'RSI above 70 means recent gains have been much bigger than recent losses: strong upward momentum.',
    },
    {
      type: 'choose',
      prompt: 'RSI is above 70. What is the right way to read that?',
      options: ['Sell immediately, it is overbought', 'Momentum is strong; in an uptrend RSI can stay high for a long time', 'The company is overvalued', 'A crash is coming tomorrow'],
      correct: 1,
      hint: 'Did price fall the moment RSI touched 70?',
      explain: '"Overbought" is not a sell signal by itself. Strong trends keep RSI high. It tells you the move is stretched, not that it is over.',
    },
    {
      type: 'choose',
      prompt: 'At the end, price makes a higher high, but RSI makes a lower high. What is that called?',
      options: ['Bullish divergence', 'Bearish divergence: momentum is fading while price still rises', 'A golden cross', 'A gap'],
      correct: 1,
      hint: 'Compare the two price peaks, then the two RSI peaks below them.',
      explain: 'Bearish divergence warns that buyers are getting weaker. Wait for price to confirm, for example a break of structure, before acting.',
    },
  ],
  wrap: 'Divergence is a warning, not a trigger. Pair it with structure in the Chart Lab.',
};

/* --------------------------------------------------------------------- */

const planLab: Mission = {
  id: 'g-plan',
  title: 'Plan a trade: stop, size, target',
  skill: 'Risk planning',
  level: 'Intermediate',
  minutes: 7,
  color: '#2ebd85',
  goal: 'On a pullback in an uptrend, place a sensible stop, size the position from a ₹1,00,000 account risking 1%, and set a 2R target.',
  lesson: 'r-position-sizing',
  build: () => {
    const { c, at } = fromAnchors([[0, 440], [8, 470], [4, 462], [8, 500], [7, 480], [3, 492]], 77, 0.0025);
    const lowIdx = argmin(range(at[3], c.length - 1), (i) => c[i].l);
    return { c, k: { swingLow: c[lowIdx].l, entry: 492, stop: 474 } };
  },
  tasks: [
    {
      type: 'pick-price',
      label: 'your stop',
      prompt: 'You want to buy near ₹492. Click where you would put your stop-loss.',
      hint: 'A stop belongs just below the pullback low, where your idea is proven wrong. Not too tight, not miles away.',
      check: (p, x) => p < x.k.swingLow && p >= x.k.swingLow * 0.97,
      answer: (x) => x.k.swingLow * 0.99,
      explain: 'Below the swing low, the pattern of higher lows would break. That is a logical place to admit you were wrong.',
    },
    {
      type: 'number',
      unit: 'shares',
      prompt: 'Let us use a stop at ₹474 for the maths. Entry ₹492, account ₹1,00,000, risk 1% (₹1,000). How many shares can you buy?',
      hint: 'Risk per share = 492 − 474 = ₹18. Shares = ₹1,000 ÷ ₹18. Round down.',
      correct: 55,
      explain: '₹1,000 ÷ ₹18 = 55.5, so 55 shares. Position value is about ₹27,060, but the loss if stopped out is only about ₹990.',
    },
    {
      type: 'choose',
      prompt: 'You want a target of 2R (twice what you risk). Where is it?',
      options: ['₹510', '₹528', '₹546', '₹600'],
      correct: 1,
      hint: '1R is ₹18 per share. Add 2 × ₹18 to the entry.',
      explain: '₹492 + ₹36 = ₹528. Win 2R, lose 1R: you can be right only 40% of the time and still come out ahead before costs.',
    },
    {
      type: 'choose',
      prompt: 'Price drops to ₹474. What do you do?',
      options: ['Move the stop lower to give it room', 'Exit as planned and write it in your journal', 'Buy more to average down', 'Turn off the screen and hope'],
      correct: 1,
      hint: 'The plan was made when you were calm.',
      explain: 'Taking the planned 1R loss is the whole point. Small losses keep you in the game long enough for your edge to work.',
    },
  ],
  wrap: 'Do this before every trade. The Replay Lab sizes positions by risk for you so you can practise it bar by bar.',
};

/* --------------------------------------------------------------------- */

const doubleTop: Mission = {
  id: 'g-double-top',
  title: 'Trade the double top',
  skill: 'Chart patterns',
  level: 'Intermediate',
  minutes: 6,
  color: '#818cf8',
  goal: 'Find the two tops, mark the neckline, catch the break and measure the pattern target.',
  lesson: 'c-chart-patterns',
  build: () => {
    const { c, at } = fromAnchors([[0, 600], [12, 680], [8, 640], [8, 681], [8, 641], [4, 615], [5, 604]], 88, 0.003);
    const maxH = Math.max(...c.map((k) => k.h));
    const neck = Math.min(...range(at[1], at[3]).map((i) => c[i].l));
    const top2 = argmax(range(at[2], c.length - 1), (i) => c[i].h);
    const brk = firstClose(c, at[3] + 1, (k) => k.c < neck);
    return { c, k: { maxH, neck, top2, brk, mid: at[2] } };
  },
  tasks: [
    {
      type: 'pick-candle',
      prompt: 'Click the second top: the second time price failed at the same high.',
      hint: 'There are two peaks at about the same height. Click the one on the right.',
      check: (i, x) => i > x.k.mid && x.c[i].h >= x.k.maxH * 0.99,
      answer: (x) => x.k.top2,
      explain: 'Buyers tried twice to push past the same high and failed both times. Supply is heavy up there.',
    },
    {
      type: 'pick-price',
      label: 'neckline',
      prompt: 'Click the neckline: the low between the two tops.',
      hint: 'Find the dip in the middle of the M shape.',
      check: (p, x) => near(p, x.k.neck, 0.012),
      answer: (x) => x.k.neck,
      explain: 'The neckline is the pattern’s trigger. Until it breaks, a double top is only a possibility.',
    },
    {
      type: 'pick-candle',
      prompt: 'Click the first candle that closes below the neckline.',
      hint: 'After the second top, follow price down to your dashed line.',
      check: (i, x) => i === x.k.brk || i === x.k.brk + 1,
      answer: (x) => x.k.brk,
      explain: 'The close below the neckline completes the pattern.',
    },
    {
      type: 'choose',
      prompt: 'Tops near ₹680, neckline near ₹640. Where is the usual measured target?',
      options: ['About ₹600 (height of the pattern projected down from the neckline)', '₹720', '₹640', '₹500'],
      correct: 0,
      hint: 'Height = 680 − 640 = ₹40. Subtract it from the neckline.',
      explain: '₹640 − ₹40 ≈ ₹600. Measured targets are rough guides; many patterns fall short or fail.',
    },
  ],
  wrap: 'Patterns fail often. Practise recognising them in the Pattern Trainer and always plan the failure case first.',
};

export const MISSIONS: Mission[] = [candleReading, trendStructure, supportResistance, volumeLab, maLab, rsiLab, planLab, doubleTop];

export function findMission(id: string) {
  return MISSIONS.find((m) => m.id === id);
}

/** Points for one task: 100, minus 25 per wrong try and 20 per hint, never below 20. 0 if revealed. */
export function taskPoints(wrong: number, hints: number, revealed: boolean): number {
  if (revealed) return 0;
  return Math.max(20, 100 - wrong * 25 - hints * 20);
}
