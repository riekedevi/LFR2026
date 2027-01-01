import type { Timestamp } from 'firebase/firestore';

export type LetterStatus = 'active' | 'disabled' | 'draft';
export type GiftType = 'none' | 'shopeepay' | 'dana_kaget' | 'other';
export type FeedbackVisibility = 'public' | 'private';
export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'hidden';

export type FlowerDesignId =
  | 'none'
  | 'pink_roses'
  | 'tulips'
  | 'sunflowers'
  | 'cherry_blossom'
  | 'lavender'
  | 'peonies'
  | 'daisies'
  | 'lilies'
  | 'baby_breath'
  | 'hydrangea';

export interface SiteSettings {
  projectName: string;
  websiteTitle: string;
  websiteSubtitle: string;
  adminDisplayName: string;
  defaultSenderName: string;
  autoApprovePublicFeedback: boolean;
  updatedAt?: Timestamp | null;
}

export interface LetterRecord {
  letterId: string;
  uniqueShareToken: string;
  recipientName: string;
  senderName: string;
  letterTitle: string;
  greeting: string;
  letterContent: string;
  closingMessage: string;
  status: LetterStatus;
  musicEnabled: boolean;
  musicTrackIds: string[];
  flowerDesign?: FlowerDesignId;
  accessCount: number;
  isSent?: boolean;
  sentAt?: Timestamp | null;
  firstReadAt?: Timestamp | null;
  lastReadAt?: Timestamp | null;
  giftEnabled?: boolean;
  giftType?: GiftType;
  giftUrl?: string;
  giftMessage?: string;
  voiceNoteId?: string;
  voiceNoteMimeType?: string;
  voiceNoteUrl?: string;
  voiceNoteStoragePath?: string;
  voiceNoteDurationSec?: number;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  publishedAt?: Timestamp | null;
}

export interface FeedbackRecord {
  feedbackId: string;
  letterId: string;
  recipientName: string;
  letterTitle: string;
  displayName: string;
  message: string;
  voiceNoteId?: string;
  voiceNoteDurationSec?: number;
  voiceNoteMimeType?: string;
  visibility: FeedbackVisibility;
  moderationStatus: ModerationStatus;
  createdAt?: Timestamp | null;
}

export interface PublicFeedbackRecord {
  feedbackId: string;
  displayName: string;
  message: string;
  voiceNoteId?: string;
  voiceNoteDurationSec?: number;
  voiceNoteMimeType?: string;
  createdAt?: Timestamp | null;
  approvedAt?: Timestamp | null;
}

export interface VoiceNoteRecord {
  voiceNoteId: string;
  ownerType: 'letter' | 'feedback';
  refId: string;
  mimeType: string;
  durationSec: number;
  totalChunks: number;
  totalBytes: number;
  isPublic: boolean;
  uploadComplete?: boolean;
  createdAt?: Timestamp | null;
}

export interface MusicTrackRecord {
  musicId: string;
  title: string;
  artist: string;
  audioUrl: string;
  audioStoragePath: string;
  coverUrl: string;
  coverStoragePath: string;
  durationSec: number;
  isActive: boolean;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type AppRoute =
  | { page: 'landing' }
  | { page: 'letter'; token: string }
  | { page: 'words' }
  | { page: 'admin'; section?: AdminSection };

export type AdminSection =
  | 'overview'
  | 'letters'
  | 'recap'
  | 'create'
  | 'feedback'
  | 'public-feedback'
  | 'private-feedback'
  | 'music'
  | 'settings';
