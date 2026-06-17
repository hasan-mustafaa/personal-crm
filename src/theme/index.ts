/**
 * Dark-first design tokens for the Personal CRM.
 * Derived from the original mockups: near-black surfaces, a violet accent,
 * and a small set of semantic status colors.
 */

export const colors = {
  background: '#0B0B0D',
  surface: '#16161A',
  surfaceElevated: '#1F1F25',
  surfacePressed: '#26262E',
  border: '#26262B',
  borderStrong: '#34343C',
  text: '#F4F4F6',
  textSecondary: '#9A9AA5',
  textTertiary: '#6B6B76',
  accent: '#7C6FF0',
  accentSoft: 'rgba(124, 111, 240, 0.18)',
  onAccent: '#FFFFFF',
  danger: '#EF5C5C',
  warning: '#E0A23B',
  success: '#5BBF73',
  info: '#5B9BD9',
  overdue: '#EF5C5C',
  thisWeek: '#E0A23B',
  upcoming: '#5B9BD9',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  largeTitle: { fontSize: 30, lineHeight: 36, fontWeight: '700' as const },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 15, lineHeight: 20, fontWeight: '400' as const },
  callout: { fontSize: 14, lineHeight: 19, fontWeight: '500' as const },
  footnote: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
  caption: { fontSize: 11, lineHeight: 14, fontWeight: '500' as const },
} as const;

/** Deterministic palette for a tag based on its label. */
const TAG_PALETTE = [
  { bg: 'rgba(124, 111, 240, 0.20)', fg: '#B6ADF7' },
  { bg: 'rgba(91, 191, 115, 0.18)', fg: '#86D89A' },
  { bg: 'rgba(224, 162, 59, 0.18)', fg: '#E7BC73' },
  { bg: 'rgba(91, 155, 217, 0.18)', fg: '#8CBDE8' },
  { bg: 'rgba(239, 92, 92, 0.16)', fg: '#F08A8A' },
  { bg: 'rgba(196, 110, 204, 0.18)', fg: '#D89BDE' },
] as const;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function tagColor(label: string): { bg: string; fg: string } {
  return TAG_PALETTE[hashString(label) % TAG_PALETTE.length];
}

/** Avatar background colors, chosen deterministically from a name. */
const AVATAR_COLORS = [
  '#7C6FF0',
  '#5BBF73',
  '#E0A23B',
  '#5B9BD9',
  '#EF5C5C',
  '#C46ECC',
  '#3FB6A8',
] as const;

export function avatarColor(name: string): string {
  return AVATAR_COLORS[hashString(name) % AVATAR_COLORS.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
