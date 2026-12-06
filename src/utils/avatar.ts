/** Up to two initials from a display name ("Sarah Okafor" → "SO", "maya" → "M"). */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]!.charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0) : '';
  return (first + last).toUpperCase();
}

/** Soft background / readable foreground pairs for initials avatars (all ≥ 4.5:1). */
export const AVATAR_TINTS = [
  { bg: '#E3F1EA', fg: '#17634A' },
  { bg: '#FDF1DC', fg: '#7A4800' },
  { bg: '#E6EEFC', fg: '#2549A8' },
  { bg: '#FBE7F0', fg: '#962F5D' },
  { bg: '#EEEAFF', fg: '#4B39B8' },
  { bg: '#E5F4F7', fg: '#1D5F6E' },
] as const;

/** Deterministic tint so the same person always gets the same color. */
export function pickTint(seed: string): (typeof AVATAR_TINTS)[number] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_TINTS[hash % AVATAR_TINTS.length]!;
}
