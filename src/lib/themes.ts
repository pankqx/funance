// Colour themes. Each one keeps the same calm, low-contrast backgrounds,
// never pure white, no pink, and leaves green and red for price moves only.
export const THEMES = [
  { id: 'blue', name: 'Ocean blue', dark: '#4a8ae6', light: '#2f6fc4', note: 'The classic calm blue' },
  { id: 'teal', name: 'Lagoon teal', dark: '#2fb4a8', light: '#0f857b', note: 'Cool and soft on the eyes' },
  { id: 'indigo', name: 'Indigo night', dark: '#7d88f0', light: '#4a54c6', note: 'Deep and quiet' },
  { id: 'violet', name: 'Lavender dusk', dark: '#a08ef0', light: '#6a52c4', note: 'Gentle lavender' },
  { id: 'amber', name: 'Desert sand', dark: '#d9a24a', light: '#9a6410', note: 'Warm, like evening light' },
  { id: 'graphite', name: 'Graphite', dark: '#9aa8c0', light: '#4c586c', note: 'Almost no colour at all' },
] as const;

export type AccentId = (typeof THEMES)[number]['id'];
export const ACCENT_IDS = THEMES.map((t) => t.id) as AccentId[];
