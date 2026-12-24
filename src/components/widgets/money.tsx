import { useMemo, useState } from 'react';
import { LineSvg, Legend, NumberField, Slider, Stat, WidgetFrame } from '../ui';
import { pct, rupees, rupeesShort } from '../../lib/format';
import { quickSeries } from '../../lib/market';

export function CompoundWidget() {
  const [monthly, setMonthly] = useState(5000);
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(12);
  const [start, setStart] = useState(0);
  const data = useMemo(() => {
    const r = rate / 100 / 12;
    const inv: number[] = [];
    const val: number[] = [];
    let v = start;
    let invested = start;
    inv.push(invested);
    val.push(v);
    for (let m = 1; m <= years * 12; m++) {
      v = v * (1 + r) + monthly;
      invested += monthly;
      if (m % 12 === 0) {
        inv.push(invested);
        val.push(v);
      }
    }
    return { inv, val };
  }, [monthly, years, rate, start]);
  const final = data.val[data.val.length - 1];
  const invested = data.inv[data.inv.length - 1];
  return (
    <WidgetFrame title="Compounding machine" note="Returns are an assumption, not a promise. Equity returns swing a lot from year to year; long periods smooth them out.">
      <div className="grid2">
        <Slider label="Invest every month" value={monthly} min={500} max={100000} step={500} onChange={setMonthly} format={(v) => rupees(v)} />
        <Slider label="Starting amount" value={start} min={0} max={1000000} step={10000} onChange={setStart} format={(v) => rupees(v)} />
        <Slider label="Years" value={years} min={1} max={40} onChange={setYears} />
        <Slider label="Yearly return (assumed)" value={rate} min={1} max={20} step={0.5} onChange={setRate} format={(v) => `${v}%`} />
      </div>
      <div className="stats">
        <Stat label="You put in" value={rupeesShort(invested)} />
        <Stat label="It grows to" value={rupeesShort(final)} tone="up" />
        <Stat label="Money made by money" value={rupeesShort(final - invested)} tone="accent" sub={`${((final / Math.max(1, invested) - 1) * 100).toFixed(0)}% on top of what you invested`} />
        <Stat label="Rule of 72" value={`${(72 / rate).toFixed(1)} yrs`} sub="to double at this rate" />
      </div>
      <LineSvg series={[{ values: data.val, color: 'var(--up)', label: 'Value' }, { values: data.inv, color: 'var(--muted)', dash: '6 4' }]} yLabel={rupeesShort} zero fillFirst xLabels={['Year 0', `Year ${Math.round(years / 2)}`, `Year ${years}`]} />
      <Legend items={[{ color: 'var(--up)', label: 'Portfolio value' }, { color: 'var(--muted)', label: 'Money you put in' }]} />
    </WidgetFrame>
  );
}

export function InflationWidget() {
  const [amount, setAmount] = useState(100000);
  const [infl, setInfl] = useState(6);
  const [years, setYears] = useState(15);
  const [fd, setFd] = useState(6.5);
  const [tax, setTax] = useState(20);
  const real = amount / Math.pow(1 + infl / 100, years);
  const fdPost = fd * (1 - tax / 100);
  const fdReal = (Math.pow(1 + fdPost / 100, years) / Math.pow(1 + infl / 100, years)) * amount;
  const series = Array.from({ length: years + 1 }, (_, y) => amount / Math.pow(1 + infl / 100, y));
  const fdSeries = Array.from({ length: years + 1 }, (_, y) => (Math.pow(1 + fdPost / 100, y) / Math.pow(1 + infl / 100, y)) * amount);
  return (
    <WidgetFrame title="The silent thief: inflation" note="Retail inflation in India has often run around 4 to 7% a year. Interest is taxed at your slab rate, so the after-tax return is what counts.">
      <div className="grid2">
        <Slider label="Money kept as cash" value={amount} min={10000} max={1000000} step={10000} onChange={setAmount} format={(v) => rupees(v)} />
        <Slider label="Inflation per year" value={infl} min={2} max={10} step={0.5} onChange={setInfl} format={(v) => `${v}%`} />
        <Slider label="Years" value={years} min={1} max={40} onChange={setYears} />
        <Slider label="FD interest" value={fd} min={3} max={9} step={0.25} onChange={setFd} format={(v) => `${v}%`} />
        <Slider label="Your tax slab" value={tax} min={0} max={30} step={5} onChange={setTax} format={(v) => `${v}%`} />
      </div>
      <div className="stats">
        <Stat label="Cash buys only" value={rupeesShort(real)} tone="down" sub={`in today's money after ${years} years`} />
        <Stat label="FD after tax buys" value={rupeesShort(fdReal)} tone={fdReal >= amount ? 'up' : 'down'} sub={`${fdPost.toFixed(2)}% after tax vs ${infl}% inflation`} />
        <Stat label="Real FD return" value={pct(((1 + fdPost / 100) / (1 + infl / 100) - 1) * 100, 2)} sub="per year, after inflation" />
      </div>
      <LineSvg series={[{ values: fdSeries, color: 'var(--accent)' }, { values: series, color: 'var(--down)' }]} yLabel={rupeesShort} zero />
      <Legend items={[{ color: 'var(--accent)', label: 'FD (after tax, in today’s rupees)' }, { color: 'var(--down)', label: 'Cash under the mattress' }]} />
    </WidgetFrame>
  );
}

export function SipVsLumpWidget() {
  const [seed, setSeed] = useState(11);
  const total = 120000;
  const data = useMemo(() => {
    const s = quickSeries(seed, 12 * 21, 100, 0.012, 0.0004);
    const monthly = s.filter((_, i) => i % 21 === 0).slice(0, 12).map((c) => c.c);
    const lumpUnits = total / monthly[0];
    let sipUnits = 0;
    monthly.forEach((p) => (sipUnits += total / 12 / p));
    const last = s[s.length - 1].c;
    return { monthly, lumpValue: lumpUnits * last, sipValue: sipUnits * last, lumpAvg: monthly[0], sipAvg: total / sipUnits, last };
  }, [seed]);
  return (
    <WidgetFrame title="SIP or lump sum? Run a year" note="Each run is one simulated year of a made-up fund. Neither choice wins every time; SIP trades some upside for a smoother ride.">
      <LineSvg series={[{ values: data.monthly, color: 'var(--accent)' }]} yLabel={(v) => `₹${v.toFixed(0)}`} xLabels={['Jan', 'Jun', 'Dec']} />
      <div className="stats">
        <Stat label="Lump sum (₹1.2L in Jan)" value={rupeesShort(data.lumpValue)} tone={data.lumpValue >= total ? 'up' : 'down'} sub={`bought at ₹${data.lumpAvg.toFixed(2)}`} />
        <Stat label="SIP (₹10k each month)" value={rupeesShort(data.sipValue)} tone={data.sipValue >= total ? 'up' : 'down'} sub={`average cost ₹${data.sipAvg.toFixed(2)}`} />
        <Stat label="Winner this time" value={data.lumpValue > data.sipValue ? 'Lump sum' : 'SIP'} tone="accent" />
      </div>
      <button type="button" className="btn" onClick={() => setSeed((s) => s + 1)}>Run another year</button>
    </WidgetFrame>
  );
}

export function EmergencyFundWidget() {
  const [exp, setExp] = useState(25000);
  const [months, setMonths] = useState(6);
  const [save, setSave] = useState(8000);
  const [have, setHave] = useState(20000);
  const target = exp * months;
  const left = Math.max(0, target - have);
  const toGo = save > 0 ? Math.ceil(left / save) : Infinity;
  const done = Math.min(1, have / target);
  return (
    <WidgetFrame title="Build your safety net first" note="Keep it somewhere boring and easy to reach: a savings account, a sweep FD or a liquid fund. Not in stocks or crypto.">
      <div className="grid2">
        <NumberField label="Monthly must-pay expenses" value={exp} onChange={setExp} min={0} prefix="₹" />
        <Slider label="Months of cover" value={months} min={3} max={12} onChange={setMonths} hint="3 if your job is very stable, 6 to 12 if income is uneven" />
        <NumberField label="Already saved" value={have} onChange={setHave} min={0} prefix="₹" />
        <NumberField label="You can save each month" value={save} onChange={setSave} min={0} prefix="₹" />
      </div>
      <div className="progress big"><span style={{ width: `${done * 100}%` }} /></div>
      <div className="stats">
        <Stat label="Target safety net" value={rupees(target)} tone="accent" />
        <Stat label="Still to save" value={rupees(left)} />
        <Stat label="Time to finish" value={left === 0 ? 'Done!' : Number.isFinite(toGo) ? `${toGo} months` : 'Set a saving amount'} tone={left === 0 ? 'up' : undefined} />
      </div>
    </WidgetFrame>
  );
}

export function CostsWidget() {
  const [trades, setTrades] = useState(40);
  const [size, setSize] = useState(50000);
  const [cost, setCost] = useState(0.1);
  const [capital, setCapital] = useState(100000);
  const yearly = trades * 12 * size * 2 * (cost / 100);
  const drag = (yearly / capital) * 100;
  return (
    <WidgetFrame title="How costs eat a trader alive" note="Add brokerage, STT, exchange fees, GST, stamp duty, SEBI fees and slippage into one all-in cost per side. Your broker's charges calculator shows the real figure for each trade type.">
      <div className="grid2">
        <Slider label="Trades per month" value={trades} min={1} max={300} onChange={setTrades} />
        <Slider label="Average trade size" value={size} min={5000} max={1000000} step={5000} onChange={setSize} format={(v) => rupeesShort(v)} />
        <Slider label="All-in cost per side" value={cost} min={0.01} max={0.5} step={0.01} onChange={setCost} format={(v) => `${v.toFixed(2)}%`} />
        <Slider label="Your trading capital" value={capital} min={10000} max={2000000} step={10000} onChange={setCapital} format={(v) => rupeesShort(v)} />
      </div>
      <div className="stats">
        <Stat label="Costs per year" value={rupees(yearly)} tone="down" />
        <Stat label="As % of your capital" value={`${drag.toFixed(1)}%`} tone={drag > 10 ? 'down' : 'accent'} sub="you must earn this just to break even" />
      </div>
    </WidgetFrame>
  );
}

export function PeCalcWidget() {
  const [price, setPrice] = useState(1200);
  const [eps, setEps] = useState(48);
  const [growth, setGrowth] = useState(15);
  const pe = eps > 0 ? price / eps : NaN;
  const peg = growth > 0 ? pe / growth : NaN;
  const ey = eps > 0 ? (eps / price) * 100 : NaN;
  const yearsToPay = eps > 0 ? Math.log(1 + (price / eps) * (growth / 100)) / Math.log(1 + growth / 100) : NaN;
  return (
    <WidgetFrame title="Price vs earnings" note="A low P/E is not automatically cheap and a high one is not automatically expensive. Compare with the company's own history and its peers, and ask why.">
      <div className="grid3">
        <NumberField label="Share price" value={price} onChange={setPrice} min={1} prefix="₹" />
        <NumberField label="Earnings per share (yearly)" value={eps} onChange={setEps} prefix="₹" />
        <Slider label="Expected profit growth" value={growth} min={0} max={50} onChange={setGrowth} format={(v) => `${v}%/yr`} />
      </div>
      <div className="stats">
        <Stat label="P/E ratio" value={Number.isFinite(pe) ? pe.toFixed(1) : 'n/a (loss)'} tone="accent" sub="₹ paid for each ₹1 of yearly profit" />
        <Stat label="Earnings yield" value={Number.isFinite(ey) ? `${ey.toFixed(2)}%` : 'n/a'} sub="compare with an FD rate" />
        <Stat label="PEG" value={Number.isFinite(peg) ? peg.toFixed(2) : 'n/a'} sub="near 1 = price roughly matches growth" />
        <Stat label="Payback at that growth" value={Number.isFinite(yearsToPay) ? `${yearsToPay.toFixed(1)} yrs` : 'n/a'} sub="years of profits to equal the price" />
      </div>
    </WidgetFrame>
  );
}
