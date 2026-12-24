// Black-Scholes pricing and payoff maths for the options lab.
// Index options in India are European style, so Black-Scholes is a fair teaching model.

function erf(x: number): number {
  // Abramowitz-Stegun approximation
  const s = Math.sign(x);
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}

export function normCdf(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

export function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

export interface Greeks {
  price: number;
  delta: number;
  gamma: number;
  theta: number; // per day
  vega: number; // per 1 vol point
}

/** S spot, K strike, T years, r rate, v volatility (annual, fraction). */
export function blackScholes(type: 'call' | 'put', S: number, K: number, T: number, r: number, v: number): Greeks {
  if (T <= 0 || v <= 0) {
    const intrinsic = type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0);
    return { price: intrinsic, delta: type === 'call' ? (S > K ? 1 : 0) : S < K ? -1 : 0, gamma: 0, theta: 0, vega: 0 };
  }
  const sq = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + (v * v) / 2) * T) / (v * sq);
  const d2 = d1 - v * sq;
  const disc = Math.exp(-r * T);
  const price = type === 'call' ? S * normCdf(d1) - K * disc * normCdf(d2) : K * disc * normCdf(-d2) - S * normCdf(-d1);
  const delta = type === 'call' ? normCdf(d1) : normCdf(d1) - 1;
  const gamma = normPdf(d1) / (S * v * sq);
  const thetaYear = type === 'call'
    ? -(S * normPdf(d1) * v) / (2 * sq) - r * K * disc * normCdf(d2)
    : -(S * normPdf(d1) * v) / (2 * sq) + r * K * disc * normCdf(-d2);
  const vega = (S * normPdf(d1) * sq) / 100;
  return { price, delta, gamma, theta: thetaYear / 365, vega };
}

export interface Leg {
  id: string;
  kind: 'call' | 'put' | 'future';
  side: 'buy' | 'sell';
  strike: number;
  lots: number;
  /** Premium paid/received per unit (filled from the model when created). */
  premium: number;
}

/** Profit per unit-lot at expiry for one leg, at underlying price S. */
export function legPayoff(leg: Leg, S: number, lotSize: number): number {
  const sign = leg.side === 'buy' ? 1 : -1;
  let value: number;
  if (leg.kind === 'future') value = S - leg.strike;
  else if (leg.kind === 'call') value = Math.max(S - leg.strike, 0) - leg.premium;
  else value = Math.max(leg.strike - S, 0) - leg.premium;
  return sign * value * leg.lots * lotSize;
}

export function strategyPayoff(legs: Leg[], S: number, lotSize: number): number {
  return legs.reduce((s, l) => s + legPayoff(l, S, lotSize), 0);
}

/** Value of the position today (before expiry) using the model. */
export function strategyValueNow(legs: Leg[], S: number, T: number, r: number, v: number, lotSize: number): number {
  return legs.reduce((s, l) => {
    const sign = l.side === 'buy' ? 1 : -1;
    if (l.kind === 'future') return s + sign * (S - l.strike) * l.lots * lotSize;
    const now = blackScholes(l.kind, S, l.strike, T, r, v).price;
    return s + sign * (now - l.premium) * l.lots * lotSize;
  }, 0);
}
