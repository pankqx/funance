import { useMemo, useState } from 'react';
import { blackScholes, strategyPayoff, strategyValueNow, type Leg } from '../lib/options';
import { LineSvg, Legend, Slider, Stat } from '../components/ui';
import { rupees, rupeesShort } from '../lib/format';
import LabShell from './LabShell';

const LOT = 65;
const RATE = 0.065;

type Preset = { name: string; legs: (S: number) => Omit<Leg, 'id' | 'premium'>[] };
const round50 = (x: number) => Math.round(x / 50) * 50;

const PRESETS: Preset[] = [
  { name: 'Long call', legs: (S) => [{ kind: 'call', side: 'buy', strike: round50(S), lots: 1 }] },
  { name: 'Long put', legs: (S) => [{ kind: 'put', side: 'buy', strike: round50(S), lots: 1 }] },
  { name: 'Short put', legs: (S) => [{ kind: 'put', side: 'sell', strike: round50(S * 0.98), lots: 1 }] },
  { name: 'Bull call spread', legs: (S) => [{ kind: 'call', side: 'buy', strike: round50(S), lots: 1 }, { kind: 'call', side: 'sell', strike: round50(S * 1.02), lots: 1 }] },
  { name: 'Bear put spread', legs: (S) => [{ kind: 'put', side: 'buy', strike: round50(S), lots: 1 }, { kind: 'put', side: 'sell', strike: round50(S * 0.98), lots: 1 }] },
  { name: 'Long straddle', legs: (S) => [{ kind: 'call', side: 'buy', strike: round50(S), lots: 1 }, { kind: 'put', side: 'buy', strike: round50(S), lots: 1 }] },
  { name: 'Short strangle', legs: (S) => [{ kind: 'call', side: 'sell', strike: round50(S * 1.02), lots: 1 }, { kind: 'put', side: 'sell', strike: round50(S * 0.98), lots: 1 }] },
  { name: 'Iron condor', legs: (S) => [{ kind: 'put', side: 'buy', strike: round50(S * 0.97), lots: 1 }, { kind: 'put', side: 'sell', strike: round50(S * 0.98), lots: 1 }, { kind: 'call', side: 'sell', strike: round50(S * 1.02), lots: 1 }, { kind: 'call', side: 'buy', strike: round50(S * 1.03), lots: 1 }] },
  { name: 'Covered call (futures as stock)', legs: (S) => [{ kind: 'future', side: 'buy', strike: round50(S), lots: 1 }, { kind: 'call', side: 'sell', strike: round50(S * 1.02), lots: 1 }] },
  { name: 'Protective put', legs: (S) => [{ kind: 'future', side: 'buy', strike: round50(S), lots: 1 }, { kind: 'put', side: 'buy', strike: round50(S * 0.98), lots: 1 }] },
];

let idc = 0;
const nid = () => `leg${++idc}`;

export default function OptionsLab() {
  const [spot0] = useState(22000);
  const [days, setDays] = useState(14);
  const [iv, setIv] = useState(15);
  const [legs, setLegs] = useState<Leg[]>(() => priceLegs(PRESETS[3].legs(22000), 22000, 14, 15));
  const [spotNow, setSpotNow] = useState(22000);
  const [daysLeft, setDaysLeft] = useState(14);
  const [ivNow, setIvNow] = useState(15);

  function priceLegs(ls: Omit<Leg, 'id' | 'premium'>[], S: number, d: number, v: number): Leg[] {
    return ls.map((l) => ({ ...l, id: nid(), premium: l.kind === 'future' ? 0 : +blackScholes(l.kind, S, l.strike, d / 365, RATE, v / 100).price.toFixed(2) }));
  }

  const applyPreset = (p: Preset) => {
    setLegs(priceLegs(p.legs(spot0), spot0, days, iv));
    setSpotNow(spot0);
    setDaysLeft(days);
    setIvNow(iv);
  };

  const xs = useMemo(() => Array.from({ length: 81 }, (_, i) => spot0 * (0.92 + i * 0.002)), [spot0]);
  const expiry = xs.map((S) => strategyPayoff(legs, S, LOT));
  const today = xs.map((S) => strategyValueNow(legs, S, Math.max(0, daysLeft) / 365, RATE, ivNow / 100, LOT));
  const maxP = Math.max(...expiry);
  const minP = Math.min(...expiry);
  const edgeRising = expiry[expiry.length - 1] > expiry[expiry.length - 2] + 1;
  const edgeFalling = expiry[0] > expiry[1] + 1;
  const edgeLossHigh = expiry[expiry.length - 1] < expiry[expiry.length - 2] - 1;
  const edgeLossLow = expiry[0] < expiry[1] - 1;
  const breakevens: number[] = [];
  for (let i = 1; i < xs.length; i++) if ((expiry[i - 1] <= 0 && expiry[i] > 0) || (expiry[i - 1] >= 0 && expiry[i] < 0)) breakevens.push(xs[i - 1] + ((0 - expiry[i - 1]) * (xs[i] - xs[i - 1])) / (expiry[i] - expiry[i - 1]));
  const netPremium = legs.reduce((s, l) => s + (l.kind === 'future' ? 0 : (l.side === 'sell' ? 1 : -1) * l.premium * l.lots * LOT), 0);
  const pnlNow = strategyValueNow(legs, spotNow, Math.max(0, daysLeft) / 365, RATE, ivNow / 100, LOT);

  const greeks = legs.map((l) => {
    const sign = l.side === 'buy' ? 1 : -1;
    if (l.kind === 'future') return { delta: sign * l.lots * LOT, gamma: 0, theta: 0, vega: 0 };
    const g = blackScholes(l.kind, spotNow, l.strike, Math.max(0.0001, daysLeft) / 365, RATE, ivNow / 100);
    return { delta: sign * g.delta * l.lots * LOT, gamma: sign * g.gamma * l.lots * LOT, theta: sign * g.theta * l.lots * LOT, vega: sign * g.vega * l.lots * LOT };
  });
  const tot = greeks.reduce((a, g) => ({ delta: a.delta + g.delta, gamma: a.gamma + g.gamma, theta: a.theta + g.theta, vega: a.vega + g.vega }), { delta: 0, gamma: 0, theta: 0, vega: 0 });

  const updateLeg = (id: string, patch: Partial<Leg>) => setLegs((ls) => ls.map((l) => {
    if (l.id !== id) return l;
    const n = { ...l, ...patch };
    n.premium = n.kind === 'future' ? 0 : +blackScholes(n.kind, spot0, n.strike, days / 365, RATE, iv / 100).price.toFixed(2);
    return n;
  }));

  return (
    <LabShell title="Options Strategy Lab" intro={<>Build option positions on a simulated index (spot {spot0.toLocaleString('en-IN')}, lot {LOT}). Premiums come from the Black-Scholes model at entry. Then move the spot, the days left and implied volatility to see how the position behaves before expiry.</>}>
      <div className="card">
        <h3>Start from a strategy</h3>
        <div className="chips">
          {PRESETS.map((p) => <button key={p.name} type="button" className="chip" onClick={() => applyPreset(p)}>{p.name}</button>)}
        </div>
        <div className="grid2">
          <Slider label="Days to expiry at entry" value={days} min={1} max={60} onChange={(v) => { setDays(v); setDaysLeft(v); }} />
          <Slider label="Implied volatility at entry" value={iv} min={8} max={45} onChange={(v) => { setIv(v); setIvNow(v); }} format={(v) => `${v}%`} />
        </div>
      </div>

      <div className="card">
        <div className="row-between"><h3 style={{ margin: 0 }}>Legs</h3>
          <div className="row">
            <button className="btn" type="button" onClick={() => setLegs((ls) => [...ls, ...priceLegs([{ kind: 'call', side: 'buy', strike: round50(spot0), lots: 1 }], spot0, days, iv)])}>+ Add leg</button>
            <button className="btn ghost" type="button" onClick={() => setLegs([])}>Clear</button>
          </div>
        </div>
        <div className="tbl-wrap" style={{ marginTop: 10 }}>
          <table className="tbl">
            <thead><tr><th>Side</th><th>Type</th><th>Strike</th><th>Lots</th><th>Premium</th><th>Δ</th><th>Θ/day</th><th></th></tr></thead>
            <tbody>
              {legs.map((l, i) => (
                <tr key={l.id}>
                  <td><select aria-label="Side" value={l.side} onChange={(e) => updateLeg(l.id, { side: e.target.value as Leg['side'] })}><option value="buy">Buy</option><option value="sell">Sell</option></select></td>
                  <td><select aria-label="Type" value={l.kind} onChange={(e) => updateLeg(l.id, { kind: e.target.value as Leg['kind'] })}><option value="call">Call</option><option value="put">Put</option><option value="future">Future</option></select></td>
                  <td><input type="number" aria-label="Strike" step={50} value={l.strike} onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v) && v > 0 && v < 1e6) updateLeg(l.id, { strike: v }); }} /></td>
                  <td><input type="number" aria-label="Lots" min={1} max={50} value={l.lots} onChange={(e) => { const v = Math.round(Number(e.target.value)); if (v >= 1 && v <= 50) updateLeg(l.id, { lots: v }); }} /></td>
                  <td className="num">{l.kind === 'future' ? '—' : l.premium.toFixed(2)}</td>
                  <td className="num">{greeks[i]?.delta.toFixed(1)}</td>
                  <td className="num">{greeks[i]?.theta.toFixed(0)}</td>
                  <td><button className="btn ghost" type="button" aria-label="Remove leg" onClick={() => setLegs((ls) => ls.filter((x) => x.id !== l.id))}>✕</button></td>
                </tr>
              ))}
              {!legs.length && <tr><td colSpan={8} className="muted">No legs. Pick a strategy or add one.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>Payoff</h3>
        <LineSvg series={[{ values: expiry, color: 'var(--accent)' }, { values: today, color: 'var(--info)', dash: '6 4', width: 1.8 }, { values: xs.map(() => 0), color: 'var(--muted)', width: 1 }]} yLabel={rupeesShort} xLabels={[Math.round(xs[0]).toLocaleString('en-IN'), spot0.toLocaleString('en-IN'), Math.round(xs[xs.length - 1]).toLocaleString('en-IN')]} />
        <Legend items={[{ color: 'var(--accent)', label: 'At expiry' }, { color: 'var(--info)', label: `Today (${daysLeft} days left, IV ${ivNow}%)` }]} />
        <div className="stats">
          <Stat label={netPremium >= 0 ? 'Net premium received' : 'Net premium paid'} value={rupees(Math.abs(netPremium))} tone={netPremium >= 0 ? 'up' : 'down'} />
          <Stat label="Max profit (in range shown)" value={edgeRising || edgeFalling ? 'Unlimited / large' : rupees(maxP)} tone="up" />
          <Stat label="Max loss (in range shown)" value={edgeLossHigh || edgeLossLow ? 'Unlimited / large' : rupees(minP)} tone="down" />
          <Stat label="Breakeven(s) at expiry" value={breakevens.length ? breakevens.map((b) => Math.round(b).toLocaleString('en-IN')).join(' · ') : '—'} />
        </div>
      </div>

      <div className="card">
        <h3>Move the market</h3>
        <div className="grid3">
          <Slider label="Spot now" value={spotNow} min={Math.round(spot0 * 0.92)} max={Math.round(spot0 * 1.08)} step={10} onChange={setSpotNow} format={(v) => v.toLocaleString('en-IN')} />
          <Slider label="Days left" value={daysLeft} min={0} max={days} onChange={setDaysLeft} />
          <Slider label="Implied volatility now" value={ivNow} min={5} max={60} onChange={setIvNow} format={(v) => `${v}%`} />
        </div>
        <div className="stats">
          <Stat label="P&L now" value={rupees(pnlNow)} tone={pnlNow >= 0 ? 'up' : 'down'} />
          <Stat label="Position delta" value={tot.delta.toFixed(1)} sub="₹ change per 1-point index move" />
          <Stat label="Gamma" value={tot.gamma.toFixed(3)} />
          <Stat label="Theta" value={rupees(tot.theta)} sub="per day from time decay" tone={tot.theta >= 0 ? 'up' : 'down'} />
          <Stat label="Vega" value={rupees(tot.vega)} sub="per 1 point of IV" />
        </div>
        <p className="muted" style={{ fontSize: '0.85rem' }}>Try this: build a long straddle, then drop IV from 15% to 10% with the spot unchanged. That is IV crush. Then build an iron condor and slide days left to zero with the spot still in the middle.</p>
      </div>
    </LabShell>
  );
}
