import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Profile } from '../lib/types';
import { PLACEMENT } from '../lib/plan';
import { saveProfile, useApp } from '../lib/store';
import { checkProgressBadges } from '../lib/badges';

type Opt<T extends string> = { v: T; label: string; sub?: string };

function Choices<T extends string>({ options, value, onChange }: { options: Opt<T>[]; value: T | undefined; onChange: (v: T) => void }) {
  return (
    <div className="choice-grid" role="radiogroup">
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} className={`choice ${value === o.v ? 'on' : ''}`} onClick={() => onChange(o.v)}>
          <strong>{o.label}</strong>
          {o.sub && <small>{o.sub}</small>}
        </button>
      ))}
    </div>
  );
}

function Multi<T extends string>({ options, value, onChange }: { options: Opt<T>[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <div className="choice-grid">
      {options.map((o) => {
        const on = value.includes(o.v);
        return (
          <button key={o.v} type="button" aria-pressed={on} className={`choice ${on ? 'on' : ''}`} onClick={() => onChange(on ? value.filter((x) => x !== o.v) : [...value, o.v])}>
            <strong>{on ? '✓ ' : ''}{o.label}</strong>
            {o.sub && <small>{o.sub}</small>}
          </button>
        );
      })}
    </div>
  );
}

const STEPS = ['About you', 'Goals', 'Money', 'Temperament', 'Quick check'];

export default function Onboard() {
  const app = useApp();
  const nav = useNavigate();
  const init = app.profile;
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Partial<Profile>>(init ?? { goals: [], markets: [] });
  const [answers, setAnswers] = useState<(number | null)[]>(PLACEMENT.map(() => null));
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));

  const canNext = [
    !!p.ageBand && !!p.occupation && !!p.experience,
    (p.goals?.length ?? 0) > 0 && (p.markets?.length ?? 0) > 0 && !!p.horizon,
    !!p.capital && !!p.saving && !!p.emergencyFund && !!p.debt,
    !!p.reaction && !!p.time && !!p.style,
    answers.every((a) => a != null),
  ][step];

  const finish = () => {
    const score = answers.filter((a, i) => a === PLACEMENT[i].answer).length;
    saveProfile({ ...(p as Profile), nickname: (p.nickname ?? '').trim().slice(0, 30), quizScore: score, quizTotal: PLACEMENT.length, goals: p.goals ?? [], markets: p.markets ?? [] });
    checkProgressBadges();
    nav('/plan');
  };

  return (
    <div className="wizard">
      <div className="eyebrow">Your personal plan · step {step + 1} of {STEPS.length}</div>
      <h1>{STEPS[step]}</h1>
      <div className="progress" style={{ margin: '10px 0 20px' }}><span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      <p className="muted">Your answers stay in this browser. They are used only to build your plan. We never ask for your name, phone, PAN or bank details.</p>

      {step === 0 && (
        <>
          <div className="field">
            <label htmlFor="nick">What should we call you? (optional)</label>
            <input id="nick" type="text" maxLength={30} value={p.nickname ?? ''} onChange={(e) => set('nickname', e.target.value)} placeholder="A nickname is fine" />
          </div>
          <div className="wizard-q">Age group</div>
          <Choices value={p.ageBand} onChange={(v) => set('ageBand', v)} options={[{ v: 'under18', label: 'Under 18' }, { v: '18-24', label: '18 – 24' }, { v: '25-34', label: '25 – 34' }, { v: '35-49', label: '35 – 49' }, { v: '50plus', label: '50 or above' }]} />
          <div className="wizard-q">What do you do?</div>
          <Choices value={p.occupation} onChange={(v) => set('occupation', v)} options={[{ v: 'student', label: 'Student' }, { v: 'salaried', label: 'Salaried job' }, { v: 'business', label: 'Business / self-employed' }, { v: 'homemaker', label: 'Homemaker' }, { v: 'retired', label: 'Retired' }, { v: 'other', label: 'Other' }]} />
          <div className="wizard-q">Your experience with markets</div>
          <Choices value={p.experience} onChange={(v) => set('experience', v)} options={[
            { v: 'none', label: 'Total beginner', sub: 'Never invested or traded' },
            { v: 'investor', label: 'Investor', sub: 'SIPs, mutual funds or some stocks' },
            { v: 'new-trader', label: 'New trader', sub: 'Trading for under a year' },
            { v: 'trader', label: 'Active trader', sub: '1+ years of trading' },
            { v: 'pro', label: 'Experienced', sub: 'Years of trading, own system' },
          ]} />
        </>
      )}

      {step === 1 && (
        <>
          <div className="wizard-q">What do you want from Ticklore? (pick any)</div>
          <Multi value={p.goals ?? []} onChange={(v) => set('goals', v)} options={[
            { v: 'understand', label: 'Understand money and markets' },
            { v: 'wealth', label: 'Build long-term wealth' },
            { v: 'retire', label: 'Plan for retirement / big goals' },
            { v: 'side-income', label: 'Trade for side income' },
            { v: 'full-time', label: 'Become a full-time trader' },
            { v: 'crypto', label: 'Learn Bitcoin and crypto' },
          ]} />
          <div className="wizard-q">Which markets interest you? (pick any)</div>
          <Multi value={p.markets ?? []} onChange={(v) => set('markets', v)} options={[
            { v: 'stocks', label: 'Indian stocks' },
            { v: 'mf', label: 'Mutual funds / index funds' },
            { v: 'fno', label: 'Futures & options' },
            { v: 'crypto', label: 'Crypto' },
            { v: 'commodities', label: 'Gold / commodities' },
          ]} />
          <div className="wizard-q">How long do you usually want to hold?</div>
          <Choices value={p.horizon} onChange={(v) => set('horizon', v)} options={[{ v: 'days', label: 'Minutes to days' }, { v: 'months', label: 'Weeks to months' }, { v: 'years', label: 'Years' }]} />
        </>
      )}

      {step === 2 && (
        <>
          <p className="muted">Ranges only. This tells us how much risk is safe for you, not to sell you anything.</p>
          <div className="wizard-q">Money you could put into markets</div>
          <Choices value={p.capital} onChange={(v) => set('capital', v)} options={[{ v: 'none', label: 'Nothing yet' }, { v: 'lt10k', label: 'Under ₹10,000' }, { v: '10k-1l', label: '₹10,000 – ₹1 lakh' }, { v: '1l-5l', label: '₹1 – 5 lakh' }, { v: '5l-25l', label: '₹5 – 25 lakh' }, { v: '25lplus', label: 'Above ₹25 lakh' }]} />
          <div className="wizard-q">How much can you save each month?</div>
          <Choices value={p.saving} onChange={(v) => set('saving', v)} options={[{ v: 'none', label: 'Nothing right now' }, { v: 'lt5k', label: 'Under ₹5,000' }, { v: '5k-20k', label: '₹5,000 – ₹20,000' }, { v: '20k-50k', label: '₹20,000 – ₹50,000' }, { v: '50kplus', label: 'Above ₹50,000' }]} />
          <div className="wizard-q">Do you have an emergency fund (3–6 months of expenses)?</div>
          <Choices value={p.emergencyFund} onChange={(v) => set('emergencyFund', v)} options={[{ v: 'yes', label: 'Yes' }, { v: 'partly', label: 'Partly' }, { v: 'no', label: 'No' }]} />
          <div className="wizard-q">Any loans or credit card balances?</div>
          <Choices value={p.debt} onChange={(v) => set('debt', v)} options={[{ v: 'none', label: 'None' }, { v: 'low', label: 'Low-cost only', sub: 'home, education, car' }, { v: 'high', label: 'High-interest', sub: 'credit card, personal or app loans' }]} />
        </>
      )}

      {step === 3 && (
        <>
          <div className="wizard-q">Your portfolio falls 20% in a month. What do you do?</div>
          <Choices value={p.reaction} onChange={(v) => set('reaction', v)} options={[{ v: 'sell', label: 'Sell to stop the pain' }, { v: 'hold', label: 'Hold and wait' }, { v: 'buy-more', label: 'Buy more' }, { v: 'unsure', label: 'Honestly not sure' }]} />
          <div className="wizard-q">Time you can give each day</div>
          <Choices value={p.time} onChange={(v) => set('time', v)} options={[{ v: '15', label: '15 minutes' }, { v: '30', label: '30 minutes' }, { v: '60', label: '1 hour' }, { v: '120', label: '2 hours or more' }]} />
          <div className="wizard-q">How do you learn best?</div>
          <Choices value={p.style} onChange={(v) => set('style', v)} options={[{ v: 'visual', label: 'Seeing charts and visuals' }, { v: 'reading', label: 'Reading and examples' }, { v: 'doing', label: 'Doing and practising' }]} />
        </>
      )}

      {step === 4 && (
        <>
          <p className="muted">Six quick questions so your plan matches what you actually know. "Not sure" is a perfectly good answer.</p>
          {PLACEMENT.map((q, qi) => (
            <div key={qi}>
              <div className="wizard-q">{qi + 1}. {q.q}</div>
              <div className="choice-grid">
                {q.options.map((o, oi) => (
                  <button key={oi} type="button" className={`choice ${answers[qi] === oi ? 'on' : ''}`} aria-pressed={answers[qi] === oi} onClick={() => setAnswers((a) => a.map((x, i) => (i === qi ? oi : x)))}>
                    <strong>{o}</strong>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </>
      )}

      <div className="row-between" style={{ marginTop: 26 }}>
        <button className="btn ghost" type="button" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>← Back</button>
        {step < STEPS.length - 1 ? (
          <button className="btn primary" type="button" disabled={!canNext} onClick={() => setStep((s) => s + 1)}>Next →</button>
        ) : (
          <button className="btn primary big" type="button" disabled={!canNext} onClick={finish}>Build my plan →</button>
        )}
      </div>
    </div>
  );
}
