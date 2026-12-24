import { Link, useParams } from 'react-router-dom';
import { findTrack } from '../content';
import { useApp } from '../lib/store';
import { LABS } from './Labs';
import NotFound from './NotFound';

export default function TrackPage() {
  const { trackId = '' } = useParams();
  const t = findTrack(trackId);
  const s = useApp();
  if (!t) return <NotFound />;
  const d = t.lessons.filter((l) => s.lessons[l.id]).length;
  const next = t.lessons.find((l) => !s.lessons[l.id]) ?? t.lessons[0];
  return (
    <div className="lesson">
      <Link to="/learn" className="muted">← All tracks</Link>
      <div className="card" style={{ marginTop: 10, ['--tc' as string]: t.color }}>
        <div className="row">
          <div className="track-glyph">{t.glyph}</div>
          <div>
            <span className={`pill lvl-${t.level.split(' ')[0]}`}>{t.level}</span>
            <h1 style={{ margin: '6px 0 0' }}>{t.title}</h1>
          </div>
        </div>
        <p className="lesson-summary" style={{ marginTop: 12 }}>{t.blurb}</p>
        <h3>You will be able to</h3>
        <ul>{t.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
        <div className="progress"><span style={{ width: `${(d / t.lessons.length) * 100}%` }} /></div>
        <div className="row-between" style={{ marginTop: 12 }}>
          <span className="muted">{d} of {t.lessons.length} lessons done</span>
          <Link className="btn primary" to={`/lesson/${next.id}`}>{d === 0 ? 'Start track' : d === t.lessons.length ? 'Review from the start' : 'Continue'} →</Link>
        </div>
      </div>
      <h2 style={{ marginTop: 26 }}>Lessons</h2>
      <ul className="lesson-list">
        {t.lessons.map((l, i) => {
          const r = s.lessons[l.id];
          return (
            <li key={l.id}>
              <Link to={`/lesson/${l.id}`}>
                <span className={`lesson-num ${r ? 'done' : ''}`}>{r ? '✓' : i + 1}</span>
                <span className="lt">{l.title}<small>{l.minutes} min · {l.summary}</small></span>
                {r && <span className="pill">{r.score}%</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      {t.labs?.length ? (
        <>
          <h2 style={{ marginTop: 26 }}>Practise in the labs</h2>
          <div className="cards">
            {LABS.filter((l) => t.labs!.includes(l.id)).map((l) => (
              <Link key={l.id} to={`/labs/${l.id}`} className="card track-card" style={{ ['--tc' as string]: l.color }}>
                <div className="track-glyph">{l.icon}</div>
                <h3>{l.name}</h3>
                <p>{l.blurb}</p>
              </Link>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
