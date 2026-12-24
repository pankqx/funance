import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ALL_LESSONS, CONTENT_CHECKED, findLesson } from '../content';
import Blocks from '../components/Blocks';
import Quiz from '../components/Quiz';
import { completeLesson, saveNote, useApp } from '../lib/store';
import { checkProgressBadges } from '../lib/badges';
import NotFound from './NotFound';

export default function LessonPage() {
  const { lessonId = '' } = useParams();
  const found = findLesson(lessonId);
  const s = useApp();
  const [toast, setToast] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    setNote(s.notes[lessonId] ?? '');
    // only when the lesson changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  if (!found) return <NotFound />;
  const { lesson, track, index } = found;
  const pos = ALL_LESSONS.findIndex((x) => x.lesson.id === lesson.id);
  const prev = ALL_LESSONS[pos - 1];
  const next = ALL_LESSONS[pos + 1];
  const result = s.lessons[lesson.id];

  return (
    <article className="lesson">
      <div className="lesson-head">
        <div className="lesson-meta">
          <Link to={`/learn/${track.id}`}>{track.title}</Link>
          <span>·</span>
          <span>Lesson {index + 1} of {track.lessons.length}</span>
          <span>·</span>
          <span>{lesson.minutes} min</span>
          {result && <span className="pill" style={{ color: 'var(--up)' }}>Done · {result.score}%</span>}
        </div>
        <h1>{lesson.title}</h1>
        <p className="lesson-summary">{lesson.summary}</p>
      </div>
      <Blocks blocks={lesson.blocks} />
      <h2 style={{ marginTop: 32 }}>Check your understanding</h2>
      <Quiz
        key={lesson.id}
        questions={lesson.quiz}
        onDone={(score) => {
          const gain = completeLesson(lesson.id, score) ?? 0;
          const badges = checkProgressBadges();
          setToast([gain ? `+${gain} XP` : '', badges.length ? `Badge: ${badges.join(', ')}` : ''].filter(Boolean).join(' · ') || 'Saved');
        }}
      />
      {result && (
        <div className="done-banner">
          <strong>Lesson complete.</strong> {next ? <>Up next: <Link to={`/lesson/${next.lesson.id}`}>{next.lesson.title}</Link></> : 'You finished the whole curriculum!'}
        </div>
      )}
      <div className="card notes-box" style={{ marginTop: 20 }}>
        <label htmlFor="note" style={{ fontWeight: 700 }}>My notes on this lesson</label>
        <p className="muted" style={{ fontSize: '0.85rem', margin: '2px 0 8px' }}>Saved in this browser only.</p>
        <textarea id="note" value={note} maxLength={5000} onChange={(e) => setNote(e.target.value)} onBlur={() => saveNote(lesson.id, note)} placeholder="What will you do differently after this lesson?" />
      </div>
      <p className="muted" style={{ fontSize: '0.82rem', marginTop: 16 }}>Education only, not investment advice. Facts and rules last checked {CONTENT_CHECKED}; see the <Link to="/about">updates log</Link>.</p>
      <nav className="lesson-nav" aria-label="Lesson navigation">
        {prev ? <Link className="btn ghost" to={`/lesson/${prev.lesson.id}`}>← {prev.lesson.title}</Link> : <span />}
        {next && <Link className="btn" to={`/lesson/${next.lesson.id}`}>{next.lesson.title} →</Link>}
      </nav>
      {toast && <div className="toast" role="status">{toast}</div>}
    </article>
  );
}
