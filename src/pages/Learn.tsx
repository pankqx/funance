import { Link } from 'react-router-dom';
import { useState } from 'react';
import { ALL_LESSONS, TRACKS, CONTENT_CHECKED } from '../content';
import { useApp } from '../lib/store';

export default function Learn() {
  const s = useApp();
  const [query, setQuery] = useState('');
  const ql = query.trim().toLowerCase();
  const hits = ql.length >= 2 ? ALL_LESSONS.filter((x) => (x.lesson.title + ' ' + x.lesson.summary).toLowerCase().includes(ql)).slice(0, 12) : [];
  const done = Object.keys(s.lessons).length;
  return (
    <div>
      <div className="section-head">
        <div>
          <div className="eyebrow">Learn</div>
          <h1>The curriculum</h1>
          <p>{TRACKS.length} tracks · {ALL_LESSONS.length} lessons · you have finished {done}. Facts last checked {CONTENT_CHECKED}.</p>
        </div>
        <Link to={s.profile ? '/plan' : '/start'} className="btn primary">{s.profile ? 'Follow my plan' : 'Get a personal order'}</Link>
      </div>
      <div className="field" style={{ maxWidth: 480, marginBottom: 18 }}>
        <label htmlFor="lesson-search">Search lessons</label>
        <input id="lesson-search" type="search" placeholder="e.g. RSI, tax, stop-loss, halving" value={query} maxLength={60} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {ql.length >= 2 && (
        <div className="card" style={{ marginBottom: 18 }}>
          {hits.length ? (
            <ul className="lesson-list">
              {hits.map((x) => (
                <li key={x.lesson.id}>
                  <Link to={`/lesson/${x.lesson.id}`}>
                    <span className={`lesson-num ${s.lessons[x.lesson.id] ? 'done' : ''}`}>{s.lessons[x.lesson.id] ? '✓' : x.index + 1}</span>
                    <span className="lt">{x.lesson.title}<small>{x.track.title} · {x.lesson.minutes} min</small></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted" style={{ margin: 0 }}>No lesson matches "{query}". Try the glossary.</p>
          )}
        </div>
      )}
      <div className="cards">
        {TRACKS.map((t) => {
          const d = t.lessons.filter((l) => s.lessons[l.id]).length;
          const mins = t.lessons.reduce((a, l) => a + l.minutes, 0);
          return (
            <Link key={t.id} to={`/learn/${t.id}`} className="card track-card" style={{ ['--tc' as string]: t.color }}>
              <div className="track-glyph">{t.glyph}</div>
              <h3>{t.title}</h3>
              <p>{t.blurb}</p>
              <div className="progress"><span style={{ width: `${(d / t.lessons.length) * 100}%` }} /></div>
              <div className="track-foot"><span className={`pill lvl-${t.level.split(' ')[0]}`}>{t.level}</span><span>{d}/{t.lessons.length} · {Math.round(mins / 6) / 10} h</span></div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
