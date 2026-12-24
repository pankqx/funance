import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { addJournal, deleteJournal, saveCheckin, setRules, useApp } from '../lib/store';
import { todayKey, rupees, num } from '../lib/format';
import { checkProgressBadges } from '../lib/badges';
import { NumberField, Segmented, Stat } from '../components/ui';
import { BiasCheckWidget } from '../components/widgets/risk';

function Scale({ label, value, onChange, faces }: { label: string; value: number; onChange: (v: number) => void; faces: string[] }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontWeight: 650, marginBottom: 6 }}>{label}</div>
      <div className="scale" role="radiogroup" aria-label={label}>
        {faces.map((f, i) => (
          <button key={i} type="button" role="radio" aria-checked={value === i + 1} aria-label={`${i + 1} of 5`} className={value === i + 1 ? 'on' : ''} onClick={() => onChange(i + 1)}>{f}</button>
        ))}
      </div>
    </div>
  );
}

function Checkin() {
  const s = useApp();
  const today = s.checkins.find((c) => c.date === todayKey());
  const [mood, setMood] = useState(today?.mood ?? 3);
  const [sleep, setSleep] = useState(today?.sleep ?? 3);
  const [focus, setFocus] = useState(today?.focus ?? 3);
  const [urge, setUrge] = useState(today?.urge ?? 3);
  const [note, setNote] = useState(today?.note ?? '');
  const [done, setDone] = useState(false);
  const red = mood <= 2 || sleep <= 2 || urge >= 4;
  const amber = !red && (focus <= 2 || mood === 3);
  return (
    <div className="card">
      <h3>Daily check-in</h3>
      <p className="muted">Ten seconds before you study or trade. Your state decides your decisions.</p>
      <Scale label="Mood" value={mood} onChange={setMood} faces={['😣', '😕', '😐', '🙂', '😄']} />
      <Scale label="Sleep last night" value={sleep} onChange={setSleep} faces={['😴', '🥱', '😐', '🙂', '💪']} />
      <Scale label="Focus" value={focus} onChange={setFocus} faces={['🌫️', '☁️', '⛅', '🌤️', '☀️']} />
      <Scale label="Urge to trade / make money today" value={urge} onChange={setUrge} faces={['🧊', '🙂', '😐', '😬', '🔥']} />
      <div className={`banner ${red ? 'warn' : amber ? '' : 'ok'}`}>
        {red ? 'Red light: tired, low or itching to trade. Study or paper trade today; skip real-money decisions.' : amber ? 'Amber: fine for learning. If you trade, trade half size and only planned setups.' : 'Green light: calm and rested. Follow your plan.'}
      </div>
      <label className="field" style={{ marginTop: 10 }}>
        <span>Note (optional)</span>
        <input type="text" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Anything on your mind?" />
      </label>
      <button className="btn primary" type="button" style={{ marginTop: 10 }} onClick={() => { saveCheckin({ date: todayKey(), mood, sleep, focus, urge, note }); checkProgressBadges(); setDone(true); }}>{today || done ? 'Update today\'s check-in' : 'Save check-in'}</button>
      {s.checkins.length > 0 && <p className="muted" style={{ marginTop: 8 }}>{s.checkins.length} check-in{s.checkins.length === 1 ? '' : 's'} so far.</p>}
    </div>
  );
}

function Rules() {
  const s = useApp();
  const [list, setList] = useState<string[]>(s.rules);
  const [saved, setSaved] = useState(false);
  return (
    <div className="card">
      <h3>My trading rules</h3>
      <p className="muted">Read these out loud before every session. Edit them to match your plan.</p>
      <div className="stack">
        {list.map((r, i) => (
          <div key={i} className="rule-item">
            <span className="pill">{i + 1}</span>
            <input type="text" aria-label={`Rule ${i + 1}`} value={r} maxLength={200} onChange={(e) => { setSaved(false); setList((l) => l.map((x, j) => (j === i ? e.target.value : x))); }} />
            <button className="btn ghost" type="button" aria-label={`Remove rule ${i + 1}`} onClick={() => { setSaved(false); setList((l) => l.filter((_, j) => j !== i)); }}>✕</button>
          </div>
        ))}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" type="button" disabled={list.length >= 30} onClick={() => setList((l) => [...l, ''])}>+ Add rule</button>
        <button className="btn primary" type="button" onClick={() => { setRules(list); setSaved(true); }}>Save rules</button>
        {saved && <span className="tag-up">Saved</span>}
      </div>
      <p className="muted" style={{ fontSize: '0.85rem', marginTop: 10 }}>Your <Link to="/plan">plan</Link> can fill these with rules sized to your level.</p>
    </div>
  );
}

function Journal() {
  const s = useApp();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ instrument: '', side: 'long' as 'long' | 'short', entry: 0, exit: 0, qty: 0, setup: '', emotion: 'calm', followedPlan: true, note: '' });
  const stats = useMemo(() => {
    const j = s.journal;
    const total = j.reduce((a, x) => a + x.pnl, 0);
    const wins = j.filter((x) => x.pnl > 0).length;
    const followed = j.filter((x) => x.followedPlan);
    const broke = j.filter((x) => !x.followedPlan);
    const byEmotion: Record<string, { n: number; pnl: number }> = {};
    for (const x of j) {
      const k = x.emotion || 'unknown';
      byEmotion[k] = byEmotion[k] ?? { n: 0, pnl: 0 };
      byEmotion[k].n++;
      byEmotion[k].pnl += x.pnl;
    }
    return {
      total,
      winRate: j.length ? (wins / j.length) * 100 : 0,
      followedPct: j.length ? (followed.length / j.length) * 100 : 0,
      pnlFollowed: followed.reduce((a, x) => a + x.pnl, 0),
      pnlBroke: broke.reduce((a, x) => a + x.pnl, 0),
      byEmotion: Object.entries(byEmotion).sort((a, b) => a[1].pnl - b[1].pnl),
    };
  }, [s.journal]);

  const add = () => {
    const pnl = (f.side === 'long' ? f.exit - f.entry : f.entry - f.exit) * f.qty;
    addJournal({ ...f, pnl, source: 'manual' });
    checkProgressBadges();
    setOpen(false);
    setF({ ...f, instrument: '', entry: 0, exit: 0, qty: 0, setup: '', note: '' });
  };

  return (
    <div className="card">
      <div className="row-between"><h3 style={{ margin: 0 }}>Trading journal ({s.journal.length})</h3><button className="btn" type="button" onClick={() => setOpen((o) => !o)}>{open ? 'Close' : '+ Add a trade'}</button></div>
      <p className="muted">Replay trades are added when you save a session. You can also log paper or real trades by hand.</p>
      {open && (
        <div className="card" style={{ background: 'var(--bg2)' }}>
          <div className="grid3">
            <label className="field"><span>Instrument</span><input type="text" maxLength={60} value={f.instrument} onChange={(e) => setF({ ...f, instrument: e.target.value })} /></label>
            <div className="field"><span>Side</span><Segmented options={[{ value: 'long', label: 'Long' }, { value: 'short', label: 'Short' }]} value={f.side} onChange={(v) => setF({ ...f, side: v })} /></div>
            <label className="field"><span>Setup</span><input type="text" maxLength={120} value={f.setup} onChange={(e) => setF({ ...f, setup: e.target.value })} placeholder="e.g. pullback to 21 EMA" /></label>
            <NumberField label="Entry" value={f.entry} onChange={(v) => setF({ ...f, entry: v })} min={0} />
            <NumberField label="Exit" value={f.exit} onChange={(v) => setF({ ...f, exit: v })} min={0} />
            <NumberField label="Quantity" value={f.qty} onChange={(v) => setF({ ...f, qty: v })} min={0} />
            <label className="field"><span>Emotion before entry</span>
              <select value={f.emotion} onChange={(e) => setF({ ...f, emotion: e.target.value })}>{['calm', 'confident', 'fearful', 'greedy', 'impatient', 'FOMO', 'revenge'].map((x) => <option key={x}>{x}</option>)}</select>
            </label>
            <label className="row" style={{ alignSelf: 'end' }}><input type="checkbox" checked={f.followedPlan} onChange={(e) => setF({ ...f, followedPlan: e.target.checked })} /> Followed my plan</label>
          </div>
          <label className="field" style={{ marginTop: 10 }}><span>Lesson learned</span><textarea maxLength={2000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
          <button className="btn primary" type="button" style={{ marginTop: 10 }} disabled={!f.instrument.trim() || f.qty <= 0} onClick={add}>Save entry</button>
        </div>
      )}
      {s.journal.length > 0 && (
        <>
          <div className="stats">
            <Stat label="Total P&L" value={rupees(stats.total)} tone={stats.total >= 0 ? 'up' : 'down'} />
            <Stat label="Win rate" value={`${stats.winRate.toFixed(0)}%`} />
            <Stat label="Plan followed" value={`${stats.followedPct.toFixed(0)}%`} tone={stats.followedPct >= 90 ? 'up' : 'down'} />
            <Stat label="P&L when following plan" value={rupees(stats.pnlFollowed)} tone={stats.pnlFollowed >= 0 ? 'up' : 'down'} sub={`breaking it: ${rupees(stats.pnlBroke)}`} />
          </div>
          <h4>P&L by emotion</h4>
          <div className="chips">{stats.byEmotion.map(([k, v]) => <span key={k} className="pill">{k}: {v.n} trades, <span className={v.pnl >= 0 ? 'tag-up' : 'tag-down'}>{rupees(v.pnl)}</span></span>)}</div>
          <div className="tbl-wrap" style={{ maxHeight: 420, overflow: 'auto' }}>
            <table className="tbl">
              <thead><tr><th>Date</th><th>Instrument</th><th>Side</th><th>Entry → exit</th><th>P&L</th><th>Feeling</th><th>Plan</th><th>Note</th><th></th></tr></thead>
              <tbody>
                {[...s.journal].reverse().map((j) => (
                  <tr key={j.id}>
                    <td>{j.at ? new Date(j.at).toLocaleDateString('en-IN') : ''}</td>
                    <td>{j.instrument}</td>
                    <td>{j.side}</td>
                    <td className="num">{num(j.entry)} → {num(j.exit)}</td>
                    <td className={`num ${j.pnl >= 0 ? 'tag-up' : 'tag-down'}`}>{rupees(j.pnl)}</td>
                    <td>{j.emotion}</td>
                    <td>{j.followedPlan ? '✓' : '✕'}</td>
                    <td style={{ maxWidth: 220 }}>{j.setup}{j.note ? ` · ${j.note}` : ''}</td>
                    <td><button className="btn ghost" type="button" aria-label="Delete entry" onClick={() => deleteJournal(j.id)}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default function Mindset() {
  const s = useApp();
  return (
    <div>
      <div className="section-head">
        <div>
          <div className="eyebrow">Mindset hub</div>
          <h1>Your trading mind</h1>
          <p>Check-ins, rules and a journal: the habits of traders who last. Pair with the <Link to="/learn/mindset">Mindset track</Link>.</p>
        </div>
      </div>
      <div className="grid2">
        <Checkin />
        <Rules />
      </div>
      <div style={{ marginTop: 16 }}><Journal /></div>
      {s.replays.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Replay sessions ({s.replays.length})</h3>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Date</th><th>Instrument</th><th>Market</th><th>Return</th><th>Trades</th><th>Win rate</th><th>Max DD</th></tr></thead>
              <tbody>
                {[...s.replays].reverse().slice(0, 30).map((r) => (
                  <tr key={r.id}>
                    <td>{r.at ? new Date(r.at).toLocaleDateString('en-IN') : ''}</td><td>{r.instrument}</td><td>{r.scenario}</td>
                    <td className={`num ${r.endCash >= r.startCash ? 'tag-up' : 'tag-down'}`}>{(((r.endCash - r.startCash) / (r.startCash || 1)) * 100).toFixed(2)}%</td>
                    <td className="num">{r.trades}</td><td className="num">{r.winRate.toFixed(0)}%</td><td className="num">{r.maxDrawdownPct.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <BiasCheckWidget />
    </div>
  );
}
