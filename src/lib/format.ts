// Indian-style number formatting (lakh / crore grouping).
const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function rupees(n: number, decimals = false): string {
  if (!Number.isFinite(n)) return '₹—';
  const sign = n < 0 ? '−' : '';
  return `${sign}₹${(decimals ? inr2 : inr).format(Math.abs(n))}`;
}

export function num(n: number, d = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
}

export function pct(n: number, d = 1): string {
  if (!Number.isFinite(n)) return '—';
  return `${n >= 0 ? '' : '−'}${Math.abs(n).toFixed(d)}%`;
}

/** Short words for big rupee amounts: 1.2 L, 3.4 Cr. */
export function rupeesShort(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(2)} L`;
  if (a >= 1e3) return `${sign}₹${(a / 1e3).toFixed(1)}k`;
  return `${sign}₹${a.toFixed(0)}`;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
