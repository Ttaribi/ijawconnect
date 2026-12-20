import type { SocialPlatform } from './types';

// States where Ijaw communities are found, plus a fallback.
export const FAMILY_STATES = ['Rivers', 'Bayelsa', 'Delta', 'Ondo', 'Edo', 'Akwa Ibom', 'Other'];

export const CLANS = [
  'Okrika',
  'Kalabari',
  'Ibani (Bonny)',
  'Nembe',
  'Izon',
  'Ogbia',
  'Andoni',
  'Epie-Atissa',
  'Other',
];

export const INTERESTS = [
  'Music',
  'Faith',
  'Sports',
  'Career',
  'Students',
  'New to the city',
  'Food',
  'Learning Okrika',
  'Events',
];

export const SOCIAL_PLATFORMS: { id: SocialPlatform; label: string; url: (handle: string) => string }[] = [
  { id: 'instagram', label: 'Instagram', url: (h) => `https://instagram.com/${h}` },
  { id: 'tiktok', label: 'TikTok', url: (h) => `https://tiktok.com/@${h}` },
  { id: 'x', label: 'X', url: (h) => `https://x.com/${h}` },
  { id: 'snapchat', label: 'Snapchat', url: (h) => `https://snapchat.com/add/${h}` },
  { id: 'linkedin', label: 'LinkedIn', url: (h) => `https://linkedin.com/in/${h}` },
];

/** Strip a leading @ and any pasted profile URL down to the handle. */
export function cleanHandle(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/^https?:\/\/[^/]+\/(?:in\/|add\/)?@?([^/?#]+)/i);
  return (fromUrl ? fromUrl[1] : trimmed).replace(/^@/, '');
}
