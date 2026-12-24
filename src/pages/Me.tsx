import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_LESSONS, TRACKS } from '../content';
import { exportData, importData, LEVELS, levelFor, MAX_IMPORT_BYTES, resetAll, setTheme, streak, useApp } from '../lib/store';
import { BADGES } from '../lib/badges';
import { Stat } from '../components/ui';

export default function Me() {
  const s = useApp();
  const lvl = levelFor(s.xp);
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const done = Object.keys(s.lessons).length;

  const doExport = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ticklore-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.rel = 'noopener';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg('Backup downloaded.');
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_IMPORT_BYTES) {
      setMsg('That file is too big to be a Ticklore backup.');
      return;
    }
    const err = importData(await f.text());
    setMsg(err || 'Backup restored.');
  };

  return (
    <div>
      <div className="eyebrow">My progress</div>
      <h1>{s.profile?.nickname ? `${s.profile.nickname}'s progress` : 'Your progress'}</h1>
      <div className="card">
        <div className="row-between">
          <div><h2 style={{ margin: 0 }}>{lvl.name}</h2><span className="muted">{s.xp} XP{lvl.next ? ` · ${lvl.toNext} XP to ${lvl.next}` : ' · top level'}</span></div>
          <span className="pill">🔥 {streak(s.activeDays)}-day streak</span>
        </div>
        <div className="progress big"><span style={{ width: `${lvl.progress * 100}%` }} /></div>
        <div className="chips">{LEVELS.map((l, i) => <span key={l.name} className={`pill ${i <= lvl.idx ? '' : 'muted'}`} style={i <= lvl.idx ? { color: 'var(--accent)' } : undefined}>{l.name}</span>)}</div>
        <div className="stats">
          <Stat label="Lessons" value={`${done}/${ALL_LESSONS.length}`} />
          <Stat label="Tracks finished" value={TRACKS.filter((t) => t.lessons.every((l) => s.lessons[l.id])).length} />
          <Stat label="Replay sessions" value={s.replays.length} />
          <Stat label="Journal entries" value={s.journal.length} />
          <Stat label="Check-ins" value={s.checkins.length} />
          <Stat label="Days active" value={s.activeDays.length} />
        </div>
      </div>
      <div className="card">
        <h3>Badges</h3>
        <div className="badges">{BADGES.map((b) => <span key={b.id} className={`badge ${s.badges.includes(b.id) ? '' : 'locked'}`} title={b.how}>{b.icon} {b.name}<small className="muted">· {b.how}</small></span>)}</div>
      </div>
      <div className="card">
        <h3>Track progress</h3>
        {TRACKS.map((t) => {
          const d = t.lessons.filter((l) => s.lessons[l.id]).length;
          return (
            <div key={t.id} style={{ margin: '10px 0' }}>
              <div className="row-between"><Link to={`/learn/${t.id}`}>{t.title}</Link><span className="muted">{d}/{t.lessons.length}</span></div>
              <div className="progress"><span style={{ width: `${(d / t.lessons.length) * 100}%` }} /></div>
            </div>
          );
        })}
      </div>
      <div className="card">
        <h3>Settings and data</h3>
        <div className="row">
          <button className="btn" type="button" onClick={() => setTheme(s.theme === 'dark' ? 'light' : 'dark')}>Theme: {s.theme === 'dark' ? 'Dark' : 'Light'}</button>
          <button className="btn" type="button" onClick={doExport}>Download backup</button>
          <button className="btn" type="button" onClick={() => fileRef.current?.click()}>Restore from backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
          {!confirmReset ? (
            <button className="btn danger" type="button" onClick={() => setConfirmReset(true)}>Delete all my data</button>
          ) : (
            <>
              <span className="warn-text">This deletes your plan, progress and journal from this browser.</span>
              <button className="btn down" type="button" onClick={() => { resetAll(); setConfirmReset(false); setMsg('All data deleted.'); }}>Yes, delete everything</button>
              <button className="btn ghost" type="button" onClick={() => setConfirmReset(false)}>Cancel</button>
            </>
          )}
        </div>
        {msg && <p className="banner" role="status" style={{ marginTop: 10 }}>{msg}</p>}
        <p className="muted" style={{ fontSize: '0.85rem', marginTop: 10 }}>Everything is stored only in this browser. Use a backup to move your progress to another device.</p>
      </div>
    </div>
  );
}
