export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" style={{ fill: 'var(--accent)' }} />
      <rect x="13" y="24" width="9" height="20" rx="2" fill="#0b1426" />
      <line x1="17.5" y1="16" x2="17.5" y2="50" stroke="#0b1426" strokeWidth="3" />
      <rect x="28" y="30" width="9" height="14" rx="2" fill="#0b1426" opacity="0.55" />
      <line x1="32.5" y1="24" x2="32.5" y2="52" stroke="#0b1426" strokeWidth="3" opacity="0.55" />
      <rect x="43" y="14" width="9" height="24" rx="2" fill="#0b1426" />
      <line x1="47.5" y1="8" x2="47.5" y2="44" stroke="#0b1426" strokeWidth="3" />
    </svg>
  );
}
