import { useEffect, useMemo, useRef, useState } from 'react';
import type { FlowEdge, FlowNode, StepItem, StepVisual } from '../content/types';
import { rich } from './RichText';

/* ------------------------------------------------------------------ */
/* Flowchart                                                          */
/* ------------------------------------------------------------------ */

const CW = 240; // column width
const RH = 108; // row height
const NW = 196; // node width
const NH = 60; // node height
const TOP = 12;

/** Split a short label into at most two lines that fit a box. */
function wrap(label: string, max = 22): string[] {
  if (label.length <= max) return [label];
  const words = label.split(' ');
  let a = '';
  let i = 0;
  while (i < words.length && (a + (a ? ' ' : '') + words[i]).length <= max) {
    a += (a ? ' ' : '') + words[i];
    i++;
  }
  if (!a) return [label.slice(0, max), label.slice(max)];
  return [a, words.slice(i).join(' ')];
}

interface Geo {
  x: number;
  y: number;
}

function centre(nd: FlowNode): Geo {
  return { x: nd.c * CW + CW / 2, y: TOP + nd.r * RH + NH / 2 };
}

/** Orthogonal path between two boxes, plus a good spot for its label. */
export function edgePath(a: FlowNode, b: FlowNode, all: FlowNode[]): { d: string; lx: number; ly: number } {
  const A = centre(a);
  const B = centre(b);
  if (b.r === a.r) {
    const dir = b.c > a.c ? 1 : -1;
    const x1 = A.x + (dir * NW) / 2;
    const x2 = B.x - (dir * NW) / 2;
    return { d: `M${x1},${A.y} L${x2},${B.y}`, lx: (x1 + x2) / 2, ly: A.y - 9 };
  }
  if (b.r > a.r) {
    const blocked = all.some((o) => o !== a && o !== b && o.c === a.c && o.r > a.r && o.r < b.r);
    if (b.c === a.c && !blocked) {
      const y1 = A.y + NH / 2;
      const y2 = B.y - NH / 2;
      return { d: `M${A.x},${y1} L${B.x},${y2}`, lx: A.x + 6, ly: (y1 + y2) / 2 };
    }
    if (b.c === a.c && blocked) {
      const gx = A.x + NW / 2 + 16;
      return { d: `M${A.x + NW / 2},${A.y} L${gx},${A.y} L${gx},${B.y} L${B.x + NW / 2},${B.y}`, lx: gx + 4, ly: (A.y + B.y) / 2 };
    }
    // different column: go down to the gap under the source row, across, then down
    const y1 = A.y + NH / 2;
    const midY = TOP + a.r * RH + NH + (RH - NH) / 2;
    const y2 = B.y - NH / 2;
    return { d: `M${A.x},${y1} L${A.x},${midY} L${B.x},${midY} L${B.x},${y2}`, lx: (A.x + B.x) / 2, ly: midY - 7 };
  }
  // going back up: loop around the right-hand side
  const gx = Math.max(A.x, B.x) + NW / 2 + 16;
  return { d: `M${A.x + NW / 2},${A.y} L${gx},${A.y} L${gx},${B.y} L${B.x + NW / 2},${B.y}`, lx: gx - 2, ly: (A.y + B.y) / 2 };
}

function NodeShape({ nd, state }: { nd: FlowNode; state: 'idle' | 'seen' | 'active' }) {
  const { x, y } = centre(nd);
  const kind = nd.kind ?? 'step';
  const left = x - NW / 2;
  const top = y - NH / 2;
  const lines = wrap(nd.label);
  return (
    <g className={`fnode k-${kind} s-${state}`}>
      {kind === 'decision' ? (
        <polygon points={`${left},${y} ${left + 18},${top} ${left + NW - 18},${top} ${left + NW},${y} ${left + NW - 18},${top + NH} ${left + 18},${top + NH}`} />
      ) : (
        <rect x={left} y={top} width={NW} height={NH} rx={kind === 'start' || kind === 'end' ? NH / 2 : 12} />
      )}
      {lines.map((ln, i) => (
        <text key={i} x={x} y={y + (i - (lines.length - 1) / 2) * 17 + 5} textAnchor="middle">{ln}</text>
      ))}
    </g>
  );
}

export function Flow({ title, nodes, edges, note }: { title: string; nodes: FlowNode[]; edges: FlowEdge[]; note?: string }) {
  const [active, setActive] = useState(-1);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const [playing, setPlaying] = useState(false);
  const byId = useMemo(() => new Map(nodes.map((nd) => [nd.id, nd])), [nodes]);
  const cols = Math.max(...nodes.map((nd) => nd.c)) + 1;
  const rows = Math.max(...nodes.map((nd) => nd.r)) + 1;
  const loops = edges.some((e) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    return a && b && (b.r < a.r || (b.c === a.c && b.r - a.r > 1));
  });
  const W = cols * CW + (loops ? 24 : 0);
  const H = TOP * 2 + (rows - 1) * RH + NH;
  const uid = useRef(`fa${Math.random().toString(36).slice(2, 8)}`).current;

  const go = (i: number) => {
    const k = Math.max(0, Math.min(nodes.length - 1, i));
    setActive(k);
    setSeen((s) => new Set(s).add(k));
  };

  useEffect(() => {
    if (!playing) return;
    if (active >= nodes.length - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => go(active + 1), active < 0 ? 200 : 2600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, active]);

  const cur = active >= 0 ? nodes[active] : null;
  const idx = (id: string) => nodes.findIndex((nd) => nd.id === id);

  return (
    <figure className={`diagram flow cols-${cols}`} aria-label={`Flowchart: ${title}`}>
      <figcaption className="diagram-head">
        <span className="diagram-tag">Flowchart</span>
        <h4>{title}</h4>
      </figcaption>
      <div className="flow-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: W }} role="group" aria-label={title}>
          <defs>
            <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" className="arrowhead" />
            </marker>
            <marker id={`${uid}-b`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" className="arrowhead lit" />
            </marker>
          </defs>
          {edges.map((e, i) => {
            const a = byId.get(e.from);
            const b = byId.get(e.to);
            if (!a || !b) return null;
            const p = edgePath(a, b, nodes);
            const lit = seen.has(idx(e.from)) && seen.has(idx(e.to));
            return (
              <g key={i} className={`fedge${lit ? ' lit' : ''}`}>
                <path d={p.d} markerEnd={`url(#${uid}-${lit ? 'b' : 'a'})`} />
                {e.label && (
                  <g className="flabel">
                    <rect x={p.lx - e.label.length * 3.6 - 6} y={p.ly - 11} width={e.label.length * 7.2 + 12} height={18} rx={9} />
                    <text x={p.lx} y={p.ly + 2} textAnchor="middle">{e.label}</text>
                  </g>
                )}
              </g>
            );
          })}
          {nodes.map((nd, i) => (
            <g
              key={nd.id}
              role="button"
              tabIndex={0}
              aria-label={`${nd.label}${nd.detail ? `. ${nd.detail}` : ''}`}
              onClick={() => { setPlaying(false); go(i); }}
              onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setPlaying(false); go(i); } }}
              style={{ cursor: 'pointer' }}
            >
              <NodeShape nd={nd} state={i === active ? 'active' : seen.has(i) ? 'seen' : 'idle'} />
            </g>
          ))}
        </svg>
      </div>
      <div className="flow-detail" aria-live="polite">
        {cur ? (
          <>
            <div className="flow-detail-step">Step {active + 1} of {nodes.length}</div>
            <strong>{cur.label}</strong>
            {cur.detail && <p>{rich(cur.detail)}</p>}
          </>
        ) : (
          <p className="muted">Press <strong>Walk through</strong> to follow the flow step by step, or tap any box.</p>
        )}
      </div>
      <div className="diagram-ctrl">
        <button type="button" className="btn small primary" onClick={() => { if (active >= nodes.length - 1) { setSeen(new Set()); setActive(-1); } setPlaying((p) => !p); }}>
          {playing ? 'Pause' : active >= nodes.length - 1 ? 'Replay' : active < 0 ? 'Walk through' : 'Continue'}
        </button>
        <button type="button" className="btn small ghost" disabled={active <= 0} onClick={() => { setPlaying(false); go(active - 1); }} aria-label="Previous box">←</button>
        <button type="button" className="btn small ghost" disabled={active >= nodes.length - 1} onClick={() => { setPlaying(false); go(active + 1); }} aria-label="Next box">→</button>
        <span className="diagram-progress"><span style={{ width: `${(seen.size / nodes.length) * 100}%` }} /></span>
      </div>
      {note && <p className="diagram-note">{rich(note)}</p>}
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Step visuals                                                       */
/* ------------------------------------------------------------------ */

const VW = 320;
const VH = 180;

function scaleY(lo: number, hi: number) {
  const pad = (hi - lo) * 0.1 || Math.abs(hi) * 0.05 || 1;
  const a = lo - pad;
  const b = hi + pad;
  return (v: number) => 12 + (1 - (v - a) / (b - a)) * (VH - 24);
}

function fmt(v: number) {
  const abs = Math.abs(v);
  if (abs >= 1000) return Math.round(v).toLocaleString('en-IN');
  if (abs >= 100) return v.toFixed(0);
  return String(Math.round(v * 100) / 100);
}

function Level({ y, label }: { y: number; label?: string }) {
  return (
    <g className="sv-level">
      <line x1={0} x2={VW} y1={y} y2={y} />
      {label && <text x={VW - 4} y={y - 5} textAnchor="end">{label}</text>}
    </g>
  );
}

export function StepVisualView({ v }: { v: StepVisual }) {
  if (v.kind === 'big') {
    return (
      <div className={`sv-big tone-${v.tone ?? 'accent'}`}>
        <div className="sv-big-value">{v.value}</div>
        {v.sub && <div className="sv-big-sub">{v.sub}</div>}
      </div>
    );
  }
  if (v.kind === 'split') {
    return (
      <div className="sv-split">
        <div><strong>{v.left[0]}</strong><p>{rich(v.left[1])}</p></div>
        <div className="sv-vs">vs</div>
        <div><strong>{v.right[0]}</strong><p>{rich(v.right[1])}</p></div>
      </div>
    );
  }
  if (v.kind === 'candles') {
    const lo = Math.min(...v.data.map((d) => d[2]), v.level ?? Infinity);
    const hi = Math.max(...v.data.map((d) => d[1]), v.level ?? -Infinity);
    const y = scaleY(lo, hi);
    const slot = VW / Math.max(v.data.length, 6);
    const bw = Math.max(3, slot * 0.58);
    return (
      <svg className="sv sv-candles" viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label="Candlestick picture">
        {v.level != null && <Level y={y(v.level)} label={v.levelLabel} />}
        {v.data.map(([o, h, l, c], i) => {
          const x = slot * i + slot / 2;
          const upc = c >= o;
          return (
            <g key={i} className={`sv-c ${upc ? 'up' : 'down'}${v.mark === i ? ' mark' : ''}`} style={{ animationDelay: `${i * 35}ms` }}>
              {v.mark === i && <rect className="sv-mark" x={x - slot / 2 + 1} y={4} width={slot - 2} height={VH - 8} rx={6} />}
              <line x1={x} x2={x} y1={y(h)} y2={y(l)} />
              <rect x={x - bw / 2} y={y(Math.max(o, c))} width={bw} height={Math.max(1.5, Math.abs(y(o) - y(c)))} rx={1.5} />
            </g>
          );
        })}
      </svg>
    );
  }
  if (v.kind === 'line') {
    const vals = v.values;
    const lo = Math.min(...vals, v.level ?? Infinity);
    const hi = Math.max(...vals, v.level ?? -Infinity);
    const y = scaleY(lo, hi);
    const x = (i: number) => 8 + (i / Math.max(1, vals.length - 1)) * (VW - 16);
    const d = vals.map((val, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(val).toFixed(1)}`).join(' ');
    return (
      <svg className="sv sv-line" viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label="Line picture">
        {v.level != null && <Level y={y(v.level)} label={v.levelLabel} />}
        <path d={`${d} L${x(vals.length - 1)},${VH} L${x(0)},${VH} Z`} className="sv-area" />
        <path d={d} className="sv-path" pathLength={1} />
        {v.mark != null && vals[v.mark] != null && <circle className="sv-dot" cx={x(v.mark)} cy={y(vals[v.mark])} r={5} />}
      </svg>
    );
  }
  // bars
  const vals = v.values;
  const lo = Math.min(0, ...vals);
  const hi = Math.max(0, ...vals);
  const span = hi - lo || 1;
  const H = VH - 40;
  const yv = (val: number) => 14 + ((hi - val) / span) * H;
  const slot = VW / vals.length;
  const bw = Math.min(56, slot * 0.6);
  const pre = v.unit === '₹' ? '₹' : '';
  const post = v.unit && v.unit !== '₹' ? v.unit : '';
  return (
    <svg className="sv sv-bars" viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label="Bar picture">
      <line className="sv-zero" x1={0} x2={VW} y1={yv(0)} y2={yv(0)} />
      {vals.map((val, i) => {
        const x = slot * i + slot / 2;
        const top = Math.min(yv(val), yv(0));
        const h = Math.max(1.5, Math.abs(yv(val) - yv(0)));
        return (
          <g key={i} className={`sv-bar c${i % 6}${val < 0 ? ' neg' : ''}`} style={{ animationDelay: `${i * 60}ms` }}>
            <rect x={x - bw / 2} y={top} width={bw} height={h} rx={4} />
            <text className="sv-val" x={x} y={val < 0 ? top + h + 12 : top - 4} textAnchor="middle">{pre}{fmt(val)}{post}</text>
            <text className="sv-lab" x={x} y={VH - 4} textAnchor="middle">{v.labels[i].slice(0, 14)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Step diagram                                                       */
/* ------------------------------------------------------------------ */

export function Stepper({ title, steps }: { title: string; steps: StepItem[] }) {
  const [i, setI] = useState(0);
  const s = steps[i];
  const go = (k: number) => setI(Math.max(0, Math.min(steps.length - 1, k)));
  return (
    <figure
      className="diagram stepper"
      aria-label={`Step diagram: ${title}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(i + 1);
        if (e.key === 'ArrowLeft') go(i - 1);
      }}
    >
      <figcaption className="diagram-head">
        <span className="diagram-tag alt">Step by step</span>
        <h4>{title}</h4>
      </figcaption>
      <ol className="step-dots" aria-label="Steps">
        {steps.map((st, k) => (
          <li key={k}>
            <button type="button" className={k === i ? 'on' : k < i ? 'done' : ''} onClick={() => go(k)} aria-label={`Step ${k + 1}: ${st.title}`} aria-current={k === i ? 'step' : undefined}>
              {k + 1}
            </button>
          </li>
        ))}
      </ol>
      <div className={`step-body${s.visual ? '' : ' no-visual'}`} key={i}>
        {s.visual && <div className="step-visual"><StepVisualView v={s.visual} /></div>}
        <div className="step-text" aria-live="polite">
          <div className="step-count">Step {i + 1} of {steps.length}</div>
          <h5>{s.title}</h5>
          <p>{rich(s.x)}</p>
        </div>
      </div>
      <div className="diagram-ctrl">
        <button type="button" className="btn small ghost" disabled={i === 0} onClick={() => go(i - 1)}>← Back</button>
        {i < steps.length - 1 ? (
          <button type="button" className="btn small primary" onClick={() => go(i + 1)}>Next step →</button>
        ) : (
          <button type="button" className="btn small" onClick={() => go(0)}>Start again</button>
        )}
        <span className="diagram-progress"><span style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></span>
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Quick check                                                        */
/* ------------------------------------------------------------------ */

export function Check({ q, options, answer, why }: { q: string; options: string[]; answer: number; why: string }) {
  const [pick, setPick] = useState<number | null>(null);
  const right = pick === answer;
  return (
    <div className="qcheck" role="group" aria-label="Quick check">
      <div className="qcheck-head"><span className="diagram-tag alt2">Quick check</span><strong>{rich(q)}</strong></div>
      <div className="qcheck-opts">
        {options.map((o, k) => (
          <button
            key={k}
            type="button"
            className={`opt${pick === k ? (right ? ' right' : ' wrong') : ''}`}
            onClick={() => setPick(k)}
            disabled={right}
          >
            {rich(o)}
          </button>
        ))}
      </div>
      {pick !== null && (
        <p className={`why ${right ? 'ok' : 'no'}`} aria-live="polite">
          {right ? <>Right. {rich(why)}</> : 'Not quite. Think again and try another option.'}
        </p>
      )}
    </div>
  );
}
