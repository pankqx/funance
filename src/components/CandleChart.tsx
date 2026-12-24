import { useEffect, useMemo, useRef, useState } from 'react';
import type { Candle } from '../lib/market';
import type { Series } from '../lib/indicators';
import { num } from '../lib/format';

export interface Overlay {
  values: Series;
  color: string;
  label: string;
  width?: number;
  dash?: number[];
}
export interface Band {
  upper: Series;
  lower: Series;
  color: string;
}
export interface Panel {
  label: string;
  height?: number;
  lines?: Overlay[];
  hist?: { values: Series; pos: string; neg: string };
  levels?: number[];
  range?: [number, number];
}
export interface Marker {
  i: number;
  price: number;
  kind: 'buy' | 'sell' | 'exit' | 'stop';
  label?: string;
}
export interface HLine {
  price: number;
  color: string;
  label?: string;
  dash?: number[];
}

interface Props {
  candles: Candle[];
  overlays?: Overlay[];
  bands?: Band[];
  panels?: Panel[];
  markers?: Marker[];
  hlines?: HLine[];
  volume?: boolean;
  height?: number;
  interactive?: boolean;
  /** Keep the newest bar in view (replay mode). */
  followEnd?: boolean;
  initialCount?: number;
  /** Bars of empty space on the right. */
  rightPad?: number;
  onPick?: (i: number, price: number) => void;
  ariaLabel?: string;
  lineMode?: boolean;
}

const AXIS_W = 66;
const X_AXIS_H = 18;

function cssVar(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function fmtPrice(p: number): string {
  if (Math.abs(p) >= 100000) return Math.round(p).toLocaleString('en-IN');
  if (Math.abs(p) >= 1000) return num(p, 1);
  return num(p, 2);
}

function fmtVol(v: number): string {
  if (v >= 1e7) return (v / 1e7).toFixed(2) + ' Cr';
  if (v >= 1e5) return (v / 1e5).toFixed(2) + ' L';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'k';
  return String(Math.round(v));
}

export default function CandleChart(props: Props) {
  const {
    candles, overlays = [], bands = [], panels = [], markers = [], hlines = [], volume = true, height = 320,
    interactive = true, followEnd = false, initialCount = 120, rightPad = 3, onPick, ariaLabel, lineMode = false,
  } = props;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(600);
  const [count, setCount] = useState(Math.min(initialCount, Math.max(20, candles.length)));
  const [offset, setOffset] = useState(0); // bars hidden on the right (0 = newest at right edge)
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; offset: number; moved: boolean } | null>(null);
  const [themeTick, setThemeTick] = useState(0);

  const panelHeights = panels.map((p) => p.height ?? 90);
  const totalH = height + panelHeights.reduce((a, b) => a + b, 0) + X_AXIS_H;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setWidth(Math.max(260, Math.floor(e.contentRect.width)));
    });
    ro.observe(el);
    const mo = new MutationObserver(() => setThemeTick((t) => t + 1));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  useEffect(() => {
    if (followEnd) setOffset(0);
  }, [candles.length, followEnd]);

  const n = candles.length;
  const visCount = Math.min(count, Math.max(1, n));
  const maxOffset = Math.max(0, n - visCount);
  const off = Math.min(Math.max(0, offset), maxOffset);
  const end = n - off; // exclusive
  const start = Math.max(0, end - visCount);

  const geom = useMemo(() => {
    const plotW = width - AXIS_W;
    const slots = visCount + rightPad;
    const barW = plotW / slots;
    return { plotW, barW };
  }, [width, visCount, rightPad]);

  const xOf = (i: number) => (i - start + 0.5) * geom.barW;
  const idxAt = (x: number) => Math.floor(x / geom.barW) + start;

  // Main price range
  const range = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = start; i < end; i++) {
      const c = candles[i];
      if (!c) continue;
      lo = Math.min(lo, lineMode ? c.c : c.l);
      hi = Math.max(hi, lineMode ? c.c : c.h);
      for (const o of overlays) {
        const v = o.values[i];
        if (v != null) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
      for (const b of bands) {
        const u = b.upper[i];
        const l = b.lower[i];
        if (u != null) hi = Math.max(hi, u);
        if (l != null) lo = Math.min(lo, l);
      }
    }
    for (const h of hlines) {
      if (Number.isFinite(lo) && h.price > lo * 0.85 && h.price < hi * 1.15) {
        lo = Math.min(lo, h.price);
        hi = Math.max(hi, h.price);
      }
    }
    if (!Number.isFinite(lo)) {
      lo = 0;
      hi = 1;
    }
    const pad = (hi - lo) * 0.08 || hi * 0.01 || 1;
    return { lo: lo - pad, hi: hi + pad };
  }, [candles, start, end, overlays, bands, hlines, lineMode]);

  const yOf = (p: number) => 6 + (1 - (p - range.lo) / (range.hi - range.lo)) * (height - 12);
  const priceAt = (y: number) => range.lo + (1 - (y - 6) / (height - 12)) * (range.hi - range.lo);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.floor(width * dpr);
    cv.height = Math.floor(totalH * dpr);
    cv.style.width = width + 'px';
    cv.style.height = totalH + 'px';
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, totalH);

    const up = cssVar('--up', '#22c55e');
    const down = cssVar('--down', '#ef4444');
    const grid = cssVar('--grid', 'rgba(255,255,255,0.06)');
    const muted = cssVar('--muted', '#8b93a7');
    const text = cssVar('--text', '#e6e9ef');
    const panelBg = cssVar('--panel-line', 'rgba(255,255,255,0.12)');
    const font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.font = font;
    const { plotW, barW } = geom;

    // grid + price axis
    ctx.strokeStyle = grid;
    ctx.fillStyle = muted;
    ctx.lineWidth = 1;
    const ticks = 5;
    for (let k = 0; k <= ticks; k++) {
      const p = range.lo + ((range.hi - range.lo) * k) / ticks;
      const y = Math.round(yOf(p)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();
      ctx.fillText(fmtPrice(p), plotW + 6, y + 4);
    }

    // volume
    if (volume) {
      let vmax = 0;
      for (let i = start; i < end; i++) vmax = Math.max(vmax, candles[i]?.v ?? 0);
      const vh = height * 0.18;
      for (let i = start; i < end; i++) {
        const c = candles[i];
        if (!c || !vmax) continue;
        const h = (c.v / vmax) * vh;
        ctx.fillStyle = c.c >= c.o ? up : down;
        ctx.globalAlpha = 0.18;
        ctx.fillRect(xOf(i) - barW * 0.35, height - h, Math.max(1, barW * 0.7), h);
      }
      ctx.globalAlpha = 1;
    }

    // bands
    for (const b of bands) {
      ctx.beginPath();
      let startedB = false;
      for (let i = start; i < end; i++) {
        const u = b.upper[i];
        if (u == null) continue;
        if (!startedB) {
          ctx.moveTo(xOf(i), yOf(u));
          startedB = true;
        } else ctx.lineTo(xOf(i), yOf(u));
      }
      for (let i = end - 1; i >= start; i--) {
        const l = b.lower[i];
        if (l == null) continue;
        ctx.lineTo(xOf(i), yOf(l));
      }
      ctx.closePath();
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.12;
      if (startedB) ctx.fill();
      ctx.globalAlpha = 1;
    }

    // candles or line
    if (lineMode) {
      ctx.beginPath();
      ctx.strokeStyle = cssVar('--accent', '#f59e0b');
      ctx.lineWidth = 2;
      for (let i = start; i < end; i++) {
        const c = candles[i];
        if (i === start) ctx.moveTo(xOf(i), yOf(c.c));
        else ctx.lineTo(xOf(i), yOf(c.c));
      }
      ctx.stroke();
    } else {
      for (let i = start; i < end; i++) {
        const c = candles[i];
        if (!c) continue;
        const x = xOf(i);
        const col = c.c >= c.o ? up : down;
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, yOf(c.h));
        ctx.lineTo(Math.round(x) + 0.5, yOf(c.l));
        ctx.stroke();
        const bw = Math.max(1, barW * 0.68);
        const y1 = yOf(Math.max(c.o, c.c));
        const y2 = yOf(Math.min(c.o, c.c));
        ctx.fillRect(x - bw / 2, y1, bw, Math.max(1, y2 - y1));
      }
    }

    // overlays
    const drawLine = (o: Overlay, y: (v: number) => number) => {
      ctx.beginPath();
      ctx.strokeStyle = o.color;
      ctx.lineWidth = o.width ?? 1.6;
      ctx.setLineDash(o.dash ?? []);
      let started = false;
      for (let i = start; i < end; i++) {
        const v = o.values[i];
        if (v == null) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(xOf(i), y(v));
          started = true;
        } else ctx.lineTo(xOf(i), y(v));
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };
    overlays.forEach((o) => drawLine(o, yOf));

    // horizontal lines
    for (const h of hlines) {
      const y = yOf(h.price);
      if (y < 0 || y > height) continue;
      ctx.strokeStyle = h.color;
      ctx.lineWidth = 1.2;
      ctx.setLineDash(h.dash ?? [6, 4]);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = h.color;
      ctx.fillRect(plotW, y - 8, AXIS_W, 16);
      ctx.fillStyle = '#0b0f17';
      ctx.fillText(fmtPrice(h.price), plotW + 4, y + 4);
      if (h.label) {
        ctx.fillStyle = h.color;
        ctx.fillText(h.label, 6, y - 4);
      }
    }

    // markers
    for (const m of markers) {
      if (m.i < start || m.i >= end) continue;
      const x = xOf(m.i);
      const y = yOf(m.price);
      const isBuy = m.kind === 'buy';
      ctx.fillStyle = m.kind === 'buy' ? up : m.kind === 'sell' ? down : m.kind === 'stop' ? '#f97316' : cssVar('--accent2', '#8b5cf6');
      ctx.beginPath();
      if (isBuy) {
        ctx.moveTo(x, y + 4);
        ctx.lineTo(x - 6, y + 14);
        ctx.lineTo(x + 6, y + 14);
      } else {
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x - 6, y - 14);
        ctx.lineTo(x + 6, y - 14);
      }
      ctx.closePath();
      ctx.fill();
      if (m.label) ctx.fillText(m.label, x + 8, isBuy ? y + 14 : y - 8);
    }

    // panels
    let top = height;
    panels.forEach((p, pi) => {
      const ph = panelHeights[pi];
      ctx.strokeStyle = panelBg;
      ctx.beginPath();
      ctx.moveTo(0, top + 0.5);
      ctx.lineTo(width, top + 0.5);
      ctx.stroke();
      let lo = Infinity;
      let hi = -Infinity;
      if (p.range) {
        [lo, hi] = p.range;
      } else {
        for (let i = start; i < end; i++) {
          for (const l of p.lines ?? []) {
            const v = l.values[i];
            if (v != null) {
              lo = Math.min(lo, v);
              hi = Math.max(hi, v);
            }
          }
          const hv = p.hist?.values[i];
          if (hv != null) {
            lo = Math.min(lo, hv, 0);
            hi = Math.max(hi, hv, 0);
          }
        }
        if (!Number.isFinite(lo)) {
          lo = 0;
          hi = 1;
        }
        const pad = (hi - lo) * 0.1 || 1;
        lo -= pad;
        hi += pad;
      }
      const py = (v: number) => top + 4 + (1 - (v - lo) / (hi - lo)) * (ph - 8);
      for (const lv of p.levels ?? []) {
        ctx.strokeStyle = grid;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, py(lv));
        ctx.lineTo(plotW, py(lv));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = muted;
        ctx.fillText(String(lv), plotW + 6, py(lv) + 4);
      }
      if (p.hist) {
        const zero = py(0);
        for (let i = start; i < end; i++) {
          const v = p.hist.values[i];
          if (v == null) continue;
          ctx.fillStyle = v >= 0 ? p.hist.pos : p.hist.neg;
          ctx.globalAlpha = 0.7;
          const y = py(v);
          ctx.fillRect(xOf(i) - barW * 0.35, Math.min(y, zero), Math.max(1, barW * 0.7), Math.abs(zero - y));
        }
        ctx.globalAlpha = 1;
      }
      (p.lines ?? []).forEach((l) => drawLine(l, py));
      ctx.fillStyle = text;
      ctx.fillText(p.label, 6, top + 14);
      top += ph;
    });

    // x axis labels
    ctx.fillStyle = muted;
    const step = Math.max(1, Math.ceil(70 / barW));
    for (let i = start; i < end; i++) {
      if (i % step !== 0) continue;
      ctx.fillText(`D${i + 1}`, xOf(i) - 10, totalH - 4);
    }

    // crosshair + tooltip
    if (hover) {
      const i = Math.min(end - 1, Math.max(start, idxAt(hover.x)));
      const c = candles[i];
      if (c) {
        const x = xOf(i);
        ctx.strokeStyle = muted;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, totalH - X_AXIS_H);
        ctx.stroke();
        if (hover.y < height) {
          ctx.beginPath();
          ctx.moveTo(0, hover.y);
          ctx.lineTo(plotW, hover.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = muted;
          ctx.fillRect(plotW, hover.y - 8, AXIS_W, 16);
          ctx.fillStyle = '#0b0f17';
          ctx.fillText(fmtPrice(priceAt(hover.y)), plotW + 4, hover.y + 4);
        }
        ctx.setLineDash([]);
        const prev = candles[i - 1];
        const chg = prev ? ((c.c - prev.c) / prev.c) * 100 : 0;
        const label = `D${i + 1}  O ${fmtPrice(c.o)}  H ${fmtPrice(c.h)}  L ${fmtPrice(c.l)}  C ${fmtPrice(c.c)}  ${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%  V ${fmtVol(c.v)}`;
        const w = ctx.measureText(label).width + 12;
        ctx.fillStyle = cssVar('--card', '#121826');
        ctx.globalAlpha = 0.92;
        ctx.fillRect(4, 4, Math.min(w, plotW - 8), 20);
        ctx.globalAlpha = 1;
        ctx.fillStyle = chg >= 0 ? up : down;
        ctx.fillText(label, 10, 18);
        // overlay values
        let ly = 38;
        for (const o of overlays) {
          const v = o.values[i];
          if (v == null) continue;
          ctx.fillStyle = o.color;
          ctx.fillText(`${o.label} ${fmtPrice(v)}`, 10, ly);
          ly += 14;
        }
      }
    }
  }, [candles, overlays, bands, panels, markers, hlines, volume, width, height, totalH, start, end, geom, range, hover, themeTick, lineMode]);

  // Wheel: horizontal scroll pans; Ctrl/Shift + wheel zooms. Attached natively
  // because React's wheel listeners are passive and cannot preventDefault.
  const wheelState = useRef({ maxOffset, barW: geom.barW, n, interactive });
  wheelState.current = { maxOffset, barW: geom.barW, n, interactive };
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const onWheel = (e: WheelEvent) => {
      const w = wheelState.current;
      if (!w.interactive) return;
      if (!e.shiftKey && !e.ctrlKey && Math.abs(e.deltaY) < Math.abs(e.deltaX)) {
        e.preventDefault();
        setOffset((o) => Math.min(w.maxOffset, Math.max(0, o + Math.round(e.deltaX / w.barW))));
        return;
      }
      if (!e.ctrlKey && !e.shiftKey) return; // let the page scroll normally
      e.preventDefault();
      setCount((c) => Math.min(w.n, Math.max(20, Math.round(c * (e.deltaY > 0 ? 1.15 : 0.87)))));
    };
    cv.addEventListener('wheel', onWheel, { passive: false });
    return () => cv.removeEventListener('wheel', onWheel);
  }, []);

  const local = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel ?? 'Price chart of simulated market data'}
        onPointerDown={(e) => {
          if (!interactive) return;
          const p = local(e);
          drag.current = { x: p.x, offset: off, moved: false };
          (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = local(e);
          setHover(p);
          if (drag.current) {
            const dx = p.x - drag.current.x;
            if (Math.abs(dx) > 4) drag.current.moved = true;
            setOffset(Math.min(maxOffset, Math.max(0, drag.current.offset + Math.round(dx / geom.barW))));
          }
        }}
        onPointerUp={(e) => {
          const p = local(e);
          const d = drag.current;
          drag.current = null;
          if (d && !d.moved && onPick && p.y < height && p.x < geom.plotW) {
            const i = Math.min(end - 1, Math.max(start, idxAt(p.x)));
            onPick(i, priceAt(p.y));
          }
        }}
        onPointerLeave={() => setHover(null)}
      />
      {interactive && n > 20 && (
        <div className="chart-ctrl">
          <button type="button" aria-label="Zoom in" onClick={() => setCount((c) => Math.max(20, Math.round(c * 0.75)))}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => setCount((c) => Math.min(n, Math.round(c * 1.33)))}>−</button>
          <button type="button" aria-label="Scroll back" onClick={() => setOffset((o) => Math.min(maxOffset, o + Math.round(visCount / 3)))}>‹</button>
          <button type="button" aria-label="Scroll forward" onClick={() => setOffset((o) => Math.max(0, o - Math.round(visCount / 3)))}>›</button>
          <button type="button" aria-label="Reset view" onClick={() => { setCount(Math.min(initialCount, n)); setOffset(0); }}>⟲</button>
        </div>
      )}
    </div>
  );
}
