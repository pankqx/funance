import type { Block } from '../content/types';
import { rich } from './RichText';
import { WIDGETS } from './widgets';
import { Check, Flow, Stepper } from './diagrams';

const CALLOUT_TITLE = { tip: 'Tip', warn: 'Warning', india: 'India angle', myth: 'Myth buster', pro: 'Pro insight' } as const;

export default function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'p':
            return <p key={i}>{rich(b.x)}</p>;
          case 'h':
            return <h3 key={i}>{b.x}</h3>;
          case 'list':
            return b.ordered ? <ol key={i}>{b.items.map((it, j) => <li key={j}>{rich(it)}</li>)}</ol> : <ul key={i}>{b.items.map((it, j) => <li key={j}>{rich(it)}</li>)}</ul>;
          case 'callout':
            return (
              <aside key={i} className={`callout ${b.kind}`}>
                <div className="callout-title">{b.title ?? CALLOUT_TITLE[b.kind]}</div>
                <p>{rich(b.x)}</p>
              </aside>
            );
          case 'example':
            return (
              <div key={i} className="example">
                <div className="example-title">Example · {b.title}</div>
                <p>{rich(b.x)}</p>
              </div>
            );
          case 'table':
            return (
              <div key={i} className="tbl-wrap">
                <table className="tbl">
                  <thead><tr>{b.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead>
                  <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{rich(c)}</td>)}</tr>)}</tbody>
                </table>
              </div>
            );
          case 'steps':
            return (
              <ol key={i} className="steps">
                {b.items.map((s, j) => <li key={j}><strong>{s.title}</strong><span>{rich(s.x)}</span></li>)}
              </ol>
            );
          case 'keys':
            return (
              <div key={i} className="keys">
                <h4>Key takeaways</h4>
                <ul>{b.items.map((k, j) => <li key={j}>{rich(k)}</li>)}</ul>
              </div>
            );
          case 'flow':
            return <Flow key={i} title={b.title} nodes={b.nodes} edges={b.edges} note={b.note} />;
          case 'stepper':
            return <Stepper key={i} title={b.title} steps={b.steps} />;
          case 'check':
            return <Check key={i} q={b.q} options={b.options} answer={b.answer} why={b.why} />;
          case 'widget': {
            const W = WIDGETS[b.w];
            return W ? <W key={i} {...(b.props ?? {})} /> : null;
          }
        }
      })}
    </>
  );
}
