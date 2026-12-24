import { useState } from 'react';
import type { QuizQ } from '../content/types';
import { rich } from './RichText';

export default function Quiz({ questions, onDone }: { questions: QuizQ[]; onDone?: (score: number) => void }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const all = picked.every((p) => p != null);
  const right = picked.filter((p, i) => p === questions[i].answer).length;
  const score = questions.length ? Math.round((right / questions.length) * 100) : 100;

  return (
    <div className="quiz">
      {questions.map((q, qi) => (
        <fieldset key={qi} className="quiz-q">
          <legend>
            <span className="quiz-n">Q{qi + 1}</span> {rich(q.q)}
          </legend>
          <div className="quiz-opts">
            {q.options.map((o, oi) => {
              const chosen = picked[qi] === oi;
              const cls = submitted ? (oi === q.answer ? 'opt right' : chosen ? 'opt wrong' : 'opt') : chosen ? 'opt chosen' : 'opt';
              return (
                <button
                  type="button"
                  key={oi}
                  className={cls}
                  aria-pressed={chosen}
                  disabled={submitted}
                  onClick={() => setPicked((p) => p.map((x, i) => (i === qi ? oi : x)))}
                >
                  {rich(o)}
                </button>
              );
            })}
          </div>
          {submitted && <p className={picked[qi] === q.answer ? 'why ok' : 'why no'}>{picked[qi] === q.answer ? 'Correct. ' : 'Not quite. '}{rich(q.why)}</p>}
        </fieldset>
      ))}
      {!submitted ? (
        <button type="button" className="btn primary" disabled={!all} onClick={() => { setSubmitted(true); onDone?.(score); }}>
          Check my answers
        </button>
      ) : (
        <div className="quiz-result">
          <strong>{right} of {questions.length} right ({score}%).</strong>
          <button type="button" className="btn ghost" onClick={() => { setPicked(questions.map(() => null)); setSubmitted(false); }}>Try again</button>
        </div>
      )}
    </div>
  );
}
