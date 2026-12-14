/** Maps the Tailwind-key strings stored in Supabase `sections.color` to hex colors. */
export const SECTION_COLOR_MAP: Record<string, string> = {
  'bg-white': '#f8fafc',
  'bg-white-100': '#f8fafc',
  'bg-slate-100': '#f1f5f9',
  'bg-slate-200': '#e2e8f0',
  'bg-gray-100': '#f3f4f6',
  'bg-orange-100': '#ffedd5',
  'bg-amber-100': '#fef3c7',
  'bg-yellow-100': '#fef9c3',
  'bg-lime-100': '#ecfccb',
  'bg-green-100': '#dcfce7',
  'bg-emerald-100': '#d1fae5',
  'bg-teal-100': '#ccfbf1',
  'bg-cyan-100': '#cffafe',
  'bg-sky-100': '#e0f2fe',
  'bg-blue-100': '#dbeafe',
  'bg-indigo-100': '#e0e7ff',
  'bg-violet-100': '#ede9fe',
  'bg-purple-100': '#f3e8ff',
  'bg-pink-100': '#fce7f3',
  'bg-rose-100': '#ffe4e6',
  'bg-red-100': '#fee2e2',
};

/** Fallback background color when a section's `color` key is null or unknown. */
export const DEFAULT_SECTION_COLOR = '#e6f4f0';

/** Resolves a DB section color key or hex string to its hex background color. */
export function resolveSectionColor(key: string | null | undefined): string {
  if (!key) return DEFAULT_SECTION_COLOR;
  const trimmed = key.trim();
  if (trimmed.startsWith('#')) return trimmed;
  return SECTION_COLOR_MAP[trimmed] ?? DEFAULT_SECTION_COLOR;
}

/** Color picker options (DB stores `value`, UI displays `label` and resolved swatch). */
export const COLOR_OPTIONS = [
  { label: 'أبيض', value: 'bg-white' },
  { label: 'برتقالي', value: 'bg-orange-100' },
  { label: 'أصفر', value: 'bg-yellow-100' },
  { label: 'أزرق', value: 'bg-blue-100' },
  { label: 'أخضر', value: 'bg-green-100' },
  { label: 'وردي', value: 'bg-pink-100' },
  { label: 'بنفسجي', value: 'bg-purple-100' },
  { label: 'أحمر', value: 'bg-red-100' },
  { label: 'رمادي', value: 'bg-slate-200' },
  { label: 'سماوي', value: 'bg-cyan-100' },
  { label: 'ليموني', value: 'bg-lime-100' },
] as const;
