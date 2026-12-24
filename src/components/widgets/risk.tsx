import { useMemo, useState } from 'react';
import { LineSvg, Legend, NumberField, Segmented, Slider, Stat, WidgetFrame } from '../ui';
import { rupees, rupeesShort } from '../../lib/format';
import { expectedLosingStreak, simulateTraders } from '../../lib/montecarlo';
import { blackScholes } from '../../lib/options';

export function PositionSizeWidget() {
  const [capital, setCapital] = useState(200000);
  const [risk, setRisk] = useState(1);
  const [entry, setEntry] = useState(500);
  const [stop, setStop] = useState(485);
  const [side, setSide] = useState<'long' | 'short'>('long');
  const perShare = Math.abs(entry - stop);
  const riskRs = capital * (risk / 100);
  const qty = perShare > 0 ? Math.floor(riskRs / perShare) : 0;
  const needed = qty * entry;
  const wrongSide = side === 'long' ? stop >= entry : stop <= entry;
  const t = (r: number) => (side === 'long' ? entry + perShare * r : entry - perShare * r);
  return (
    <WidgetFrame title="Position size calculator" note="The stop decides the size, not the other way round. If the size this gives is too big for your account, the stop is too far or the trade is not for you.">
      <Segmented options={[{ value: 'long', label: 'Long (buy)' }, { value: 'short', label: 'Short (sell)' }]} value={side} onChange={setSide} />
      <div className="grid2">
        <NumberField label="Trading capital" value={capital} onChange={setCapital} min={0} prefix="₹" />
        <Slider label="Risk per trade" value={risk} min={0.25} max={5} step={0.25} onChange={setRisk} format={(v) => `${v}%`} hint="Pros usually risk 0.5 to 2%" />
        <NumberField label="Entry price" value={entry} onChange={setEntry} min={0.05} prefix="₹" />
        <NumberField label="Stop-loss price" value={stop} onChange={setStop} min={0.05} prefix="₹" />
      </div>
      {wrongSide ? (
        <p className="warn-text">For a {side} trade the stop must be {side === 'long' ? 'below' : 'above'} the entry.</p>
      ) : (
        <div className="stats">
          <Stat label="Max loss if stopped" value={rupees(riskRs)} tone="down" />
          <Stat label="Quantity" value={qty.toLocaleString('en-IN')} tone="accent" sub={`risk ₹${perShare.toFixed(2)} per share`} />
          <Stat label="Money needed" value={rupees(needed)} sub={needed > capital ? 'more than your capital: needs leverage, so skip or tighten' : `${((needed / Math.max(1, capital)) * 100).toFixed(0)}% of capital`} tone={needed > capital ? 'down' : undefined} />
          <Stat label="Targets" value={`1R ₹${t(1).toFixed(2)}`} sub={`2R ₹${t(2).toFixed(2)} · 3R ₹${t(3).toFixed(2)}`} />
        </div>
      )}
    </WidgetFrame>
  );
}

export function LossRecoveryWidget() {
  const [loss, setLoss] = useState(30);
  const need = (1 / (1 - loss / 100) - 1) * 100;
  const curve = Array.from({ length: 91 }, (_, i) => (1 / (1 - i / 100) - 1) * 100);
  return (
    <WidgetFrame title="The maths of losing" note="Losses and gains are not symmetric. This is why protecting capital matters more than chasing big wins.">
      <Slider label="Your loss" value={loss} min={1} max={90} onChange={setLoss} format={(v) => `−${v}%`} />
      <div className="stats">
        <Stat label="₹1,00,000 becomes" value={rupees(100000 * (1 - loss / 100))} tone="down" />
        <Stat label="Gain needed to get back" value={`+${need.toFixed(1)}%`} tone="accent" />
      </div>
      <LineSvg series={[{ values: curve, color: 'var(--down)' }]} yLabel={(v) => `${v.toFixed(0)}%`} xLabels={['0% loss', '45%', '90% loss']} />
    </WidgetFrame>
  );
}

export function ExpectancyWidget() {
  const [win, setWin] = useState(45);
  const [rr, setRr] = useState(2);
  const [risk, setRisk] = useState(1);
  const [seed, setSeed] = useState(3);
  const sim = useMemo(() => simulateTraders({ winRate: win / 100, rr, riskPct: risk, trades: 200, runs: 1000, ruinPct: 50, seed }), [win, rr, risk, seed]);
  const colors = ['var(--accent)', 'var(--accent2)', 'var(--up)', 'var(--down)', '#38bdf8', '#f472b6', '#a3e635', '#facc15'];
  return (
    <WidgetFrame title="Edge simulator: 1,000 traders, same rules" note="Same rules, different luck. Look at how far apart the paths end. Ruin here means losing half the account.">
      <div className="grid3">
        <Slider label="Win rate" value={win} min={20} max={80} onChange={setWin} format={(v) => `${v}%`} />
        <Slider label="Reward : risk" value={rr} min={0.5} max={4} step={0.1} onChange={setRr} format={(v) => `${v.toFixed(1)} : 1`} />
        <Slider label="Risk per trade" value={risk} min={0.5} max={10} step={0.5} onChange={setRisk} format={(v) => `${v}%`} />
      </div>
      <LineSvg series={sim.paths.slice(0, 8).map((p, i) => ({ values: p, color: colors[i], width: 1.4 }))} yLabel={(v) => `${v.toFixed(0)}`} xLabels={['trade 0', '100', '200']} />
      <div className="stats">
        <Stat label="Expectancy" value={`${sim.expectancyR >= 0 ? '+' : ''}${sim.expectancyR.toFixed(2)}R`} tone={sim.expectancyR > 0 ? 'up' : 'down'} sub="average result per trade, in units of risk" />
        <Stat label="Median account" value={`${sim.median.toFixed(0)}`} sub="after 200 trades (started at 100)" />
        <Stat label="Chance of ruin" value={`${(sim.ruinProb * 100).toFixed(1)}%`} tone={sim.ruinProb > 0.05 ? 'down' : 'up'} />
        <Stat label="Expect a losing streak of" value={`${expectedLosingStreak(win / 100, 200)} in a row`} sub="somewhere in 200 trades" />
      </div>
      <button className="btn" type="button" onClick={() => setSeed((s) => s + 1)}>Run again</button>
    </WidgetFrame>
  );
}

export function LeverageWidget() {
  const [margin, setMargin] = useState(50000);
  const [lev, setLev] = useState(5);
  const [move, setMove] = useState(-4);
  const exposure = margin * lev;
  const pnl = exposure * (move / 100);
  const pctCap = (pnl / margin) * 100;
  const wipe = -100 / lev;
  return (
    <WidgetFrame title="Leverage: the double-edged sword" note="Leverage multiplies both directions. Intraday margin and F&O are leverage. A broker can square off your position if margin runs short.">
      <div className="grid3">
        <NumberField label="Your money (margin)" value={margin} onChange={setMargin} min={1000} prefix="₹" />
        <Slider label="Leverage" value={lev} min={1} max={20} onChange={setLev} format={(v) => `${v}×`} />
        <Slider label="Price move" value={move} min={-20} max={20} step={0.5} onChange={setMove} format={(v) => `${v > 0 ? '+' : ''}${v}%`} />
      </div>
      <div className="stats">
        <Stat label="Position size" value={rupeesShort(exposure)} />
        <Stat label="Profit / loss" value={rupees(pnl)} tone={pnl >= 0 ? 'up' : 'down'} />
        <Stat label="On your money" value={`${pctCap >= 0 ? '+' : ''}${pctCap.toFixed(0)}%`} tone={pctCap >= 0 ? 'up' : 'down'} sub={pctCap <= -100 ? 'account wiped out (and you may owe more)' : undefined} />
        <Stat label="Move that wipes you out" value={`${wipe.toFixed(1)}%`} tone="down" />
      </div>
    </WidgetFrame>
  );
}

export function PayoffWidget(props: { kind?: string; side?: string }) {
  const [kind, setKind] = useState<'call' | 'put'>(props.kind === 'put' ? 'put' : 'call');
  const [side, setSide] = useState<'buy' | 'sell'>(props.side === 'sell' ? 'sell' : 'buy');
  const [strike, setStrike] = useState(22000);
  const [days, setDays] = useState(7);
  const [iv, setIv] = useState(14);
  const spot = 22000;
  const lot = 65;
  const prem = blackScholes(kind, spot, strike, days / 365, 0.065, iv / 100).price;
  const xs = Array.from({ length: 61 }, (_, i) => spot * (0.94 + i * 0.002));
  const sign = side === 'buy' ? 1 : -1;
  const pay = xs.map((S) => sign * ((kind === 'call' ? Math.max(S - strike, 0) : Math.max(strike - S, 0)) - prem) * lot);
  const be = kind === 'call' ? strike + prem : strike - prem;
  const maxLoss = side === 'buy' ? -prem * lot : -Infinity;
  const maxGain = side === 'sell' ? prem * lot : Infinity;
  return (
    <WidgetFrame title="Option payoff at expiry" note="Simulated index at 22,000 with a lot of 65 units, for teaching only. Lot sizes change; check the exchange's current contract specs. Premium comes from the Black-Scholes model.">
      <div className="grid2">
        <Segmented options={[{ value: 'call', label: 'Call' }, { value: 'put', label: 'Put' }]} value={kind} onChange={setKind} />
        <Segmented options={[{ value: 'buy', label: 'Buy' }, { value: 'sell', label: 'Sell (write)' }]} value={side} onChange={setSide} />
        <Slider label="Strike" value={strike} min={21000} max={23000} step={50} onChange={setStrike} format={(v) => v.toLocaleString('en-IN')} />
        <Slider label="Days to expiry" value={days} min={1} max={45} onChange={setDays} />
        <Slider label="Implied volatility" value={iv} min={8} max={40} onChange={setIv} format={(v) => `${v}%`} />
      </div>
      <LineSvg series={[{ values: pay, color: side === 'buy' ? 'var(--up)' : 'var(--accent2)' }, { values: xs.map(() => 0), color: 'var(--muted)', dash: '4 4', width: 1 }]} yLabel={rupeesShort} xLabels={[`${Math.round(xs[0])}`, `${spot}`, `${Math.round(xs[xs.length - 1])}`]} />
      <div className="stats">
        <Stat label="Premium per unit" value={`₹${prem.toFixed(2)}`} sub={`₹${Math.round(prem * lot).toLocaleString('en-IN')} per lot`} />
        <Stat label="Breakeven at expiry" value={be.toFixed(0)} tone="accent" />
        <Stat label="Max loss" value={Number.isFinite(maxLoss) ? rupees(maxLoss) : 'Unlimited'} tone="down" />
        <Stat label="Max gain" value={Number.isFinite(maxGain) ? rupees(maxGain) : 'Unlimited'} tone="up" />
      </div>
    </WidgetFrame>
  );
}

const BIAS_CASES = [
  { s: 'You bought at ₹500. It is now ₹380 and the reason you bought is gone. You think: "I will sell once it gets back to ₹500."', bias: 'Anchoring and loss aversion', fix: 'The market does not know your buy price. Ask: would I buy it today at ₹380? If not, why hold it?' },
  { s: 'A stock went up 40% in a week and everyone in your group is posting screenshots. You buy at the top of a green candle.', bias: 'FOMO and herd behaviour', fix: 'If you missed the entry in your plan, you missed it. Another setup will come. Write down your plan before the market opens.' },
  { s: 'You lost ₹8,000 this morning. You double your size on the next trade to win it back before lunch.', bias: 'Revenge trading', fix: 'After a hit to your daily loss limit, stop for the day. Revenge trades are the fastest way to turn a bad day into a disaster.' },
  { s: 'Five winners in a row. You feel unbeatable and skip your stop-loss on the sixth trade.', bias: 'Overconfidence', fix: 'A streak is not skill until it holds over 100+ trades. Size and stops stay the same after wins.' },
  { s: 'You only read posts and watch videos that agree your stock will go up.', bias: 'Confirmation bias', fix: 'Before every trade, write the best argument against it. If you cannot, you do not understand the trade.' },
  { s: 'You sell your winners after a small gain but hold losers for months hoping they recover.', bias: 'Disposition effect', fix: 'Let a rule decide exits: trailing stops for winners, fixed stops for losers. Cut losses short, let profits run.' },
];

export function BiasCheckWidget() {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const c = BIAS_CASES[i];
  return (
    <WidgetFrame title="Spot the mind trap" note="Everyone has these biases. Traders who last are the ones who build rules that catch them.">
      <p className="case">{c.s}</p>
      {shown ? (
        <div className="reveal">
          <p><strong>Trap:</strong> {c.bias}</p>
          <p><strong>Rule that fixes it:</strong> {c.fix}</p>
        </div>
      ) : (
        <button className="btn primary" type="button" onClick={() => setShown(true)}>Which trap is this?</button>
      )}
      <div className="row-between">
        <span className="muted">{i + 1} of {BIAS_CASES.length}</span>
        <button className="btn ghost" type="button" onClick={() => { setI((i + 1) % BIAS_CASES.length); setShown(false); }}>Next situation →</button>
      </div>
    </WidgetFrame>
  );
}
