import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export default function LabShell({ title, intro, children, right }: { title: string; intro: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <div>
      <Link to="/labs" className="muted">← All labs</Link>
      <div className="lab-head" style={{ marginTop: 8 }}>
        <div>
          <div className="eyebrow">Lab</div>
          <h1 style={{ marginBottom: 4 }}>{title}</h1>
          <p className="muted" style={{ maxWidth: 760, margin: 0 }}>{intro}</p>
        </div>
        {right}
      </div>
      {children}
      <p className="muted" style={{ fontSize: '0.8rem', marginTop: 20 }}>All prices in this lab are simulated by Ticklore and do not represent any real security. Education only, not investment advice.</p>
    </div>
  );
}
