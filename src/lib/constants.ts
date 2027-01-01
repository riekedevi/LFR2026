import type { SiteSettings } from '../types';

export const AUTHORIZED_ADMIN_EMAIL = 'riekedevif@gmail.com';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  projectName: 'Hello 2027, From Rieke',
  websiteTitle: 'FROM RIEKE, TO YOU.',
  websiteSubtitle: 'Starting 2027 with a few honest words.',
  adminDisplayName: 'Rieke Devi',
  defaultSenderName: 'Rieke Devi',
  autoApprovePublicFeedback: false,
};

// Immutable closing signature required at the end of every letter
export const SIGNATURE_CLOSING = 'Salam hangat,';
export const SIGNATURE_NAME = 'Rieke Devi';
export const SIGNATURE_POSTSCRIPT = 'otw body goals.';
export const FAREWELL_LINE = 'See you in 2027!';

// Generated editorial asset paths
export const ASSETS = {
  backdrop: '/src/assets/images/stationery_desk_backdrop_1798634245238.jpg',
  paperGrain: '/src/assets/images/paper_grain_texture_1798634245160.jpg',
  musicCoverDefault: '/src/assets/images/music_cover_default_1798634245148.jpg',
  waxSeal: '/src/assets/images/envelope_wax_seal_1798634246587.jpg',
};

// Field bounds synchronized with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  recipientNameMax: 120,
  senderNameMax: 120,
  letterTitleMax: 180,
  greetingMax: 200,
  letterContentMax: 40000,
  closingMessageMax: 1000,
  musicTrackIdsMax: 20,
  feedbackNameMax: 80,
  feedbackMessageMin: 2,
  feedbackMessageMax: 2000,
  musicTitleMax: 120,
  musicArtistMax: 120,
  projectNameMax: 120,
  websiteTitleMax: 120,
  websiteSubtitleMax: 200,
  audioMaxBytes: 25 * 1024 * 1024, // 25 MB
  voiceNoteMaxBytes: 10 * 1024 * 1024, // 10 MB
  voiceNoteChunkChars: 600000, // ~450 KB raw binary per Firestore doc (safely under 1 MB doc limit)
  voiceNoteMaxChunks: 25, // Supports up to 10 MB audio cleanly
  voiceNoteBatchChunks: 4, // ~2.4 MB base64 per batch (safely under 10 MiB Firestore batch limit)
  voiceNoteMaxDurationSec: 1800, // 30 minutes
  coverMaxBytes: 5 * 1024 * 1024, // 5 MB
  giftUrlMax: 1000,
  giftMessageMax: 300,
};

export const GIFT_TYPE_LABELS: Record<string, string> = {
  none: 'No gift',
  shopeepay: 'ShopeePay',
  dana_kaget: 'DANA Kaget',
  other: 'Gift Link',
};

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export function isAuthorizedAdminEmail(email?: string | null, emailVerified?: boolean | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL && emailVerified === true;
}

export function formatEditorialDate(timestamp?: { toDate?: () => Date } | Date | null): string {
  if (!timestamp) return '—';
  const date = typeof (timestamp as { toDate?: () => Date }).toDate === 'function'
    ? (timestamp as { toDate: () => Date }).toDate()
    : (timestamp as Date);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(timestamp?: { toDate?: () => Date } | Date | null): string {
  if (!timestamp) return '—';
  const date = typeof (timestamp as { toDate?: () => Date }).toDate === 'function'
    ? (timestamp as { toDate: () => Date }).toDate()
    : (timestamp as Date);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(timestamp?: { toDate?: () => Date } | Date | null): string {
  if (!timestamp) return '—';
  const date = typeof (timestamp as { toDate?: () => Date }).toDate === 'function'
    ? (timestamp as { toDate: () => Date }).toDate()
    : (timestamp as Date);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildLetterShareUrl(token: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/letter/${encodeURIComponent(token)}`;
}

export function buildWhatsAppShareUrl(token: string): string {
  const letterUrl = buildLetterShareUrl(token);
  const message = `Hi! I have a little letter for you. Open it here: ${letterUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
