import { useEffect, useRef, useState } from 'react';
import { sha256Hex } from '../../lib/crypto';
import { LineSvg, Slider, Stat, WidgetFrame } from '../ui';

export function HashWidget() {
  const [text, setText] = useState('Ticklore pays Asha 2 BTC');
  const [hash, setHash] = useState('');
  const [prev, setPrev] = useState('');
  useEffect(() => {
    let alive = true;
    sha256Hex(text).then((h) => {
      if (!alive) return;
      setPrev((p) => (p ? hash : h));
      setHash(h);
    });
    return () => {
      alive = false;
    };
  }, [text]);
  const diff = hash && prev ? hash.split('').filter((ch, i) => ch !== prev[i]).length : 0;
  return (
    <WidgetFrame title="SHA-256: a digital fingerprint" note="Change one letter and about every character of the fingerprint changes. Nobody can work backwards from the hash to the text. This is the hash Bitcoin uses.">
      <label className="field">
        <span>Type anything</span>
        <input type="text" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="hash mono" aria-live="polite">{hash || '…'}</div>
      <p className="muted">{diff} of 64 characters changed after your last edit.</p>
    </WidgetFrame>
  );
}

export function MiningWidget() {
  const [data, setData] = useState('Block 1: Riya pays Kabir 0.5 BTC');
  const [difficulty, setDifficulty] = useState(3);
  const [nonce, setNonce] = useState(0);
  const [hash, setHash] = useState('');
  const [mining, setMining] = useState(false);
  const [tries, setTries] = useState(0);
  const [ms, setMs] = useState(0);
  const stopRef = useRef(false);
  const target = '0'.repeat(difficulty);
  const valid = hash.startsWith(target);

  useEffect(() => {
    if (!mining) sha256Hex(`${data}|${nonce}`).then(setHash);
  }, [data, nonce, mining]);

  useEffect(() => () => { stopRef.current = true; }, []);

  const mine = async () => {
    setMining(true);
    stopRef.current = false;
    const t0 = performance.now();
    let n = 0;
    let count = 0;
    // Hash in small batches so the page stays responsive.
    while (!stopRef.current) {
      for (let b = 0; b < 200; b++) {
        const h = await sha256Hex(`${data}|${n}`);
        count++;
        if (h.startsWith(target)) {
          setNonce(n);
          setHash(h);
          setTries(count);
          setMs(performance.now() - t0);
          setMining(false);
          return;
        }
        n++;
      }
      setTries(count);
      await new Promise((r) => setTimeout(r, 0));
      if (count > 3_000_000) break;
    }
    setMining(false);
  };

  return (
    <WidgetFrame title="Mine a block yourself" note="Proof of work: keep changing the nonce until the hash starts with enough zeros. Each extra zero makes it about 16 times harder. Bitcoin miners do this trillions of times a second.">
      <label className="field">
        <span>Block data</span>
        <input type="text" value={data} maxLength={120} onChange={(e) => { setData(e.target.value); setTries(0); }} disabled={mining} />
      </label>
      <div className="grid2">
        <Slider label="Difficulty (leading zeros)" value={difficulty} min={1} max={5} onChange={setDifficulty} />
        <Slider label="Nonce (try by hand)" value={nonce} min={0} max={5000} onChange={setNonce} />
      </div>
      <div className={`hash mono ${valid ? 'ok' : 'bad'}`}>{hash || '…'}</div>
      <div className="stats">
        <Stat label="Block status" value={valid ? 'Valid ✓' : 'Not valid yet'} tone={valid ? 'up' : 'down'} />
        <Stat label="Hashes tried" value={tries.toLocaleString('en-IN')} sub={ms ? `${(ms / 1000).toFixed(2)} s` : undefined} />
      </div>
      <div className="row">
        <button className="btn primary" type="button" disabled={mining} onClick={mine}>{mining ? 'Mining…' : 'Mine it'}</button>
        {mining && <button className="btn ghost" type="button" onClick={() => { stopRef.current = true; }}>Stop</button>}
      </div>
    </WidgetFrame>
  );
}

export function HalvingWidget() {
  const eras: { year: number; reward: number }[] = [];
  let reward = 50;
  for (let i = 0; i < 12; i++) {
    eras.push({ year: i === 0 ? 2009 : 2008 + i * 4, reward });
    reward /= 2;
  }
  let supply = 0;
  const supplyCurve: number[] = [];
  eras.forEach((e) => {
    supply += e.reward * 210000;
    supplyCurve.push(supply / 1e6);
  });
  return (
    <WidgetFrame title="Bitcoin's fixed supply schedule" note="Every 210,000 blocks (about four years) the new-coin reward halves. The 2024 halving cut it to 3.125 BTC. Total supply approaches but never passes 21 million.">
      <LineSvg series={[{ values: supplyCurve, color: 'var(--accent)' }]} yLabel={(v) => `${v.toFixed(0)}M`} zero xLabels={['2009', '2032', '2052']} />
      <div className="stats">
        {eras.slice(0, 6).map((e) => (
          <Stat key={e.year} label={`From ~${e.year}`} value={`${e.reward} BTC`} sub="per block" />
        ))}
      </div>
    </WidgetFrame>
  );
}
