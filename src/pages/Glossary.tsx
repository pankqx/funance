import { useState } from 'react';
import { GLOSSARY } from '../content/glossary';

export default function Glossary() {
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('All');
  const tags = ['All', ...Array.from(new Set(GLOSSARY.map((g) => g.tag))).sort()];
  const ql = q.trim().toLowerCase();
  const list = GLOSSARY.filter((g) => (tag === 'All' || g.tag === tag) && (!ql || (g.term + ' ' + g.def).toLowerCase().includes(ql)));
  return (
    <div>
      <div className="eyebrow">Glossary</div>
      <h1>Market words, in plain English</h1>
      <div className="field" style={{ maxWidth: 420, margin: '12px 0' }}>
        <label htmlFor="gq">Search</label>
        <input id="gq" type="search" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder="e.g. theta, demat, VWAP" />
      </div>
      <div className="chips">{tags.map((t) => <button key={t} type="button" className={`chip ${tag === t ? 'on' : ''}`} onClick={() => setTag(t)}>{t}</button>)}</div>
      <p className="muted">{list.length} terms</p>
      <div className="glossary-list">
        {list.map((g) => (
          <div key={g.term} className="gl"><strong>{g.term}</strong> <span className="pill">{g.tag}</span><p>{g.def}</p></div>
        ))}
      </div>
    </div>
  );
}
