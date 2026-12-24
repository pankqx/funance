import { useId, type ReactNode } from 'react';

export function Slider(props: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string; hint?: string }) {
  const id = useId();
  return (
    <div className="slider">
      <label htmlFor={id}>
        <span>{props.label}</span>
        <output>{props.format ? props.format(props.value) : props.value}</output>
      </label>
      <input id={id} type="range" min={props.min} max={props.max} step={props.step ?? 1} value={props.value} onChange={(e) => props.onChange(Number(e.target.value))} />
      {props.hint && <small className="muted">{props.hint}</small>}
    </div>
  );
}

export function NumberField(props: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; prefix?: string; suffix?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <div className="field-row">
        {props.prefix && <span className="affix">{props.prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={Number.isFinite(props.value) ? props.value : ''}
          min={props.min}
          max={props.max}
          step={props.step ?? 'any'}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) props.onChange(Math.min(props.max ?? 1e12, Math.max(props.min ?? -1e12, v)));
          }}
        />
        {props.suffix && <span className="affix">{props.suffix}</span>}
      </div>
    </div>
  );
}

export function Segmented<T extends string>(props: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label?: string }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={props.label}>
      {props.options.map((o) => (
        <button type="button" role="radio" aria-checked={o.value === props.value} key={o.value} className={o.value === props.value ? 'on' : ''} onClick={() => props.onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, tone, sub }: { label: string; value: ReactNode; tone?: 'up' | 'down' | 'accent'; sub?: ReactNode }) {
  return (
    <div className={`stat ${tone ?? ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function WidgetFrame({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return (
    <section className="widget">
      <header className="widget-head">
        <span className="widget-tag">Try it</span>
        <h4>{title}</h4>
      </header>
      {children}
      {note && <p className="widget-note">{note}</p>}
    </section>
  );
}

/** Small responsive SVG line chart for widgets. */
export function LineSvg(props: { series: { values: number[]; color: string; label?: string; width?: number; dash?: string }[]; height?: number; yLabel?: (v: number) => string; zero?: boolean; xLabels?: string[]; fillFirst?: boolean }) {
  const W = 600;
  const H = props.height ?? 200;
  const all = props.series.flatMap((s) => s.values).filter(Number.isFinite);
  let lo = Math.min(...all, props.zero ? 0 : Infinity);
  let hi = Math.max(...all);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    lo = 0;
    hi = 1;
  }
  if (lo === hi) hi = lo + 1;
  const len = Math.max(...props.series.map((s) => s.values.length), 2);
  const x = (i: number) => 48 + (i / (len - 1)) * (W - 56);
  const y = (v: number) => 10 + (1 - (v - lo) / (hi - lo)) * (H - 30);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + (hi - lo) * t);
  return (
    <svg className="linesvg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Line chart">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={48} x2={W - 8} y1={y(t)} y2={y(t)} className="grid" />
          <text x={4} y={y(t) + 4} className="axis">{props.yLabel ? props.yLabel(t) : t.toFixed(0)}</text>
        </g>
      ))}
      {props.series.map((s, si) => {
        const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
        return (
          <g key={si}>
            {si === 0 && props.fillFirst && <path d={`${d} L${x(s.values.length - 1)},${y(lo)} L${x(0)},${y(lo)} Z`} fill={s.color} opacity={0.12} />}
            <path d={d} fill="none" stroke={s.color} strokeWidth={s.width ?? 2.2} strokeDasharray={s.dash} vectorEffect="non-scaling-stroke" />
          </g>
        );
      })}
      {props.xLabels?.map((l, i) => (
        <text key={i} x={x((i / Math.max(1, props.xLabels!.length - 1)) * (len - 1)) - 8} y={H - 4} className="axis">{l}</text>
      ))}
    </svg>
  );
}

export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label}><i style={{ background: i.color }} />{i.label}</span>
      ))}
    </div>
  );
}
