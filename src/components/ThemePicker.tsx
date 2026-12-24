import { useEffect, useRef, useState } from 'react';
import { setAccent, setTheme, useApp } from '../lib/store';
import { THEMES } from '../lib/themes';

/** Mode switch and colour swatches. Used in the top bar pop-up and on the Me page. */
export function ThemeChooser() {
  const s = useApp();
  return (
    <div className="theme-chooser">
      <div className="segmented" role="radiogroup" aria-label="Mode">
        {(['dark', 'light'] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={s.theme === m} className={s.theme === m ? 'on' : ''} onClick={() => setTheme(m)}>
            {m === 'dark' ? '☾ Dark' : '☀ Light'}
          </button>
        ))}
      </div>
      <div className="swatches" role="radiogroup" aria-label="Colour theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={s.accent === t.id}
            className={`swatch${s.accent === t.id ? ' on' : ''}`}
            onClick={() => setAccent(t.id)}
          >
            <span className="swatch-dot" style={{ background: s.theme === 'dark' ? t.dark : t.light }} />
            <span className="swatch-text"><strong>{t.name}</strong><small>{t.note}</small></span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ThemePicker() {
  const s = useApp();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const current = THEMES.find((t) => t.id === s.accent) ?? THEMES[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="theme-picker" ref={wrap}>
      <button className="icon-btn" type="button" aria-label="Theme and colours" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
        <span className="swatch-dot" style={{ background: s.theme === 'dark' ? current.dark : current.light }} />
      </button>
      {open && (
        <div className="theme-pop" role="dialog" aria-label="Theme and colours">
          <div className="theme-pop-title">Theme</div>
          <ThemeChooser />
        </div>
      )}
    </div>
  );
}
