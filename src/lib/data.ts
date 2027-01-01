import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTaskSnapshot,
} from 'firebase/storage';
import {
  auth,
  db,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
  storage,
} from './firebase';
import { DEFAULT_SITE_SETTINGS, ID_PATTERN, LIMITS } from './constants';
import { generateDocumentId, generateShareToken } from './crypto';
import { sanitizeRichTextForSave } from './richText';
import {
  deleteVoiceNoteRecord,
  prepareVoiceNoteChunks,
  saveFeedbackWithVoiceNote,
  setVoiceNoteVisibility,
} from './voiceNote';
import type {
  FeedbackRecord,
  FeedbackVisibility,
  FlowerDesignId,
  GiftType,
  LetterRecord,
  LetterStatus,
  ModerationStatus,
  MusicTrackRecord,
  PublicFeedbackRecord,
  SiteSettings,
} from '../types';

const SETTINGS_DOC = doc(db, 'settings', 'site');

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(SETTINGS_DOC);
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    const data = snap.data() as Partial<SiteSettings>;
    const rawName = (data.projectName || '').trim();
    const resolvedProjectName =
      !rawName || rawName === 'Dear 2026 by Rieke'
        ? DEFAULT_SITE_SETTINGS.projectName
        : rawName;
    const rawSubtitle = (data.websiteSubtitle || '').trim();
    const resolvedWebsiteSubtitle =
      !rawSubtitle || rawSubtitle === 'A little letter before 2027 begins.'
        ? DEFAULT_SITE_SETTINGS.websiteSubtitle
        : rawSubtitle;
    return {
      projectName: resolvedProjectName,
      websiteTitle: data.websiteTitle || DEFAULT_SITE_SETTINGS.websiteTitle,
      websiteSubtitle: resolvedWebsiteSubtitle,
      adminDisplayName: data.adminDisplayName || DEFAULT_SITE_SETTINGS.adminDisplayName,
      defaultSenderName: data.defaultSenderName || DEFAULT_SITE_SETTINGS.defaultSenderName,
      autoApprovePublicFeedback: Boolean(data.autoApprovePublicFeedback),
      updatedAt: data.updatedAt ?? null,
    };
  } catch (error) {
    // Graceful fallback if settings doc hasn't been created yet or rules are pending
    if (isPermissionDeniedError(error)) {
      return DEFAULT_SITE_SETTINGS;
    }
    console.warn('Could not load site settings:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function saveSiteSettings(settings: Omit<SiteSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(SETTINGS_DOC, {
      projectName: settings.projectName.trim().slice(0, LIMITS.projectNameMax),
      websiteTitle: settings.websiteTitle.trim().slice(0, LIMITS.websiteTitleMax),
      websiteSubtitle: settings.websiteSubtitle.trim().slice(0, LIMITS.websiteSubtitleMax),
      adminDisplayName: settings.adminDisplayName.trim().slice(0, LIMITS.recipientNameMax),
      defaultSenderName: settings.defaultSenderName.trim().slice(0, LIMITS.senderNameMax),
      autoApprovePublicFeedback: Boolean(settings.autoApprovePublicFeedback),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================
// LETTERS
// ============================================================

export type PublicLetterResult =
  | { state: 'found'; letter: LetterRecord }
  | { state: 'unavailable' }
  | { state: 'error'; message: string };

export async function fetchLetterByToken(token: string): Promise<PublicLetterResult> {
  const cleaned = token.trim();
  if (!cleaned || cleaned.length < 16 || cleaned.length > 64 || !ID_PATTERN.test(cleaned)) {
    return { state: 'unavailable' };
  }
  const path = `letters/${cleaned}`;
  try {
    const snap = await getDoc(doc(db, 'letters', cleaned));
    if (!snap.exists()) {
      return { state: 'unavailable' };
    }
    const data = snap.data() as LetterRecord;
    if (data.status !== 'active') {
      return { state: 'unavailable' };
    }
    return { state: 'found', letter: data };
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return { state: 'unavailable' };
    }
    return {
      state: 'error',
      message: 'We could not open this letter right now. Please try again in a moment.',
    };
  }
}

export async function fetchAdminLetterById(letterId: string): Promise<LetterRecord | null> {
  const path = `letters/${letterId}`;
  try {
    const snap = await getDoc(doc(db, 'letters', letterId));
    return snap.exists() ? (snap.data() as LetterRecord) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function incrementLetterAccessCount(letter: LetterRecord): Promise<void> {
  const token = letter.uniqueShareToken;
  if (!token || !ID_PATTERN.test(token)) return;
  try {
    const viewedKey = `dear2026_viewed_${token}`;
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(viewedKey)) {
      return;
    }
    const updates: Record<string, unknown> = {
      accessCount: increment(1),
      lastReadAt: serverTimestamp(),
    };
    if (!letter.firstReadAt) {
      updates.firstReadAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'letters', token), updates);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(viewedKey, '1');
    }
  } catch {
    // Non-blocking: view count failures should never interrupt reading
  }
}

export async function markLetterSent(letterId: string, isSent: boolean): Promise<void> {
  const path = `letters/${letterId}`;
  try {
    await updateDoc(doc(db, 'letters', letterId), {
      isSent,
      sentAt: isSent ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAdminLetters(): Promise<LetterRecord[]> {
  const path = 'letters';
  try {
    const q = query(collection(db, 'letters'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LetterRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface LetterDraftInput {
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
  giftEnabled: boolean;
  giftType: GiftType;
  giftUrl: string;
  giftMessage: string;
  voiceNoteId?: string;
  voiceNoteMimeType?: string;
  voiceNoteUrl?: string;
  voiceNoteStoragePath?: string;
  voiceNoteDurationSec?: number;
}

function normalizeGiftPayload(input: LetterDraftInput) {
  const rawUrl = input.giftUrl.trim().slice(0, LIMITS.giftUrlMax);
  const safeHttpsUrl = rawUrl.startsWith('https://') ? rawUrl : '';
  const enabled = Boolean(input.giftEnabled && safeHttpsUrl);
  return {
    giftEnabled: enabled,
    giftType: enabled ? (input.giftType === 'none' ? 'other' : input.giftType) : ('none' as GiftType),
    giftUrl: enabled ? safeHttpsUrl : '',
    giftMessage: input.giftMessage.trim().slice(0, LIMITS.giftMessageMax),
  };
}

export async function createLetter(input: LetterDraftInput): Promise<LetterRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Administrator sign-in is required.');
  }
  const token = generateShareToken(32);
  const path = `letters/${token}`;
  const sanitizedContent = sanitizeRichTextForSave(input.letterContent).slice(
    0,
    LIMITS.letterContentMax
  );
  const cleanTrackIds = Array.from(new Set(input.musicTrackIds.filter((id) => ID_PATTERN.test(id)))).slice(
    0,
    LIMITS.musicTrackIdsMax
  );
  const gift = normalizeGiftPayload(input);

  const payload = {
    letterId: token,
    uniqueShareToken: token,
    recipientName: input.recipientName.trim().slice(0, LIMITS.recipientNameMax),
    senderName: (input.senderName.trim() || 'Rieke Devi').slice(0, LIMITS.senderNameMax),
    letterTitle: input.letterTitle.trim().slice(0, LIMITS.letterTitleMax),
    greeting: input.greeting.trim().slice(0, LIMITS.greetingMax),
    letterContent: sanitizedContent,
    closingMessage: input.closingMessage.trim().slice(0, LIMITS.closingMessageMax),
    status: input.status,
    musicEnabled: Boolean(input.musicEnabled),
    musicTrackIds: cleanTrackIds,
    flowerDesign: input.flowerDesign || 'pink_roses',
    ...gift,
    voiceNoteId: input.voiceNoteId || '',
    voiceNoteMimeType: input.voiceNoteId ? (input.voiceNoteMimeType || 'audio/webm').slice(0, 80) : '',
    voiceNoteUrl: input.voiceNoteUrl?.startsWith('https://') ? input.voiceNoteUrl : '',
    voiceNoteStoragePath: input.voiceNoteUrl?.startsWith('https://')
      ? (input.voiceNoteStoragePath || '').slice(0, 500)
      : '',
    voiceNoteDurationSec:
      input.voiceNoteId || input.voiceNoteUrl?.startsWith('https://')
        ? Math.min(Math.max(Number(input.voiceNoteDurationSec || 0), 0), 3600)
        : 0,
    accessCount: 0,
    isSent: false,
    ownerId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...(input.status === 'active' ? { publishedAt: serverTimestamp() } : {}),
  };

  try {
    await setDoc(doc(db, 'letters', token), payload);
    const saved = await getDoc(doc(db, 'letters', token));
    return saved.data() as LetterRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLetter(
  letterId: string,
  existing: LetterRecord,
  input: LetterDraftInput
): Promise<void> {
  const path = `letters/${letterId}`;
  const sanitizedContent = sanitizeRichTextForSave(input.letterContent).slice(
    0,
    LIMITS.letterContentMax
  );
  const cleanTrackIds = Array.from(new Set(input.musicTrackIds.filter((id) => ID_PATTERN.test(id)))).slice(
    0,
    LIMITS.musicTrackIdsMax
  );
  const gift = normalizeGiftPayload(input);

  const updates: Record<string, unknown> = {
    recipientName: input.recipientName.trim().slice(0, LIMITS.recipientNameMax),
    senderName: (input.senderName.trim() || 'Rieke Devi').slice(0, LIMITS.senderNameMax),
    letterTitle: input.letterTitle.trim().slice(0, LIMITS.letterTitleMax),
    greeting: input.greeting.trim().slice(0, LIMITS.greetingMax),
    letterContent: sanitizedContent,
    closingMessage: input.closingMessage.trim().slice(0, LIMITS.closingMessageMax),
    status: input.status,
    musicEnabled: Boolean(input.musicEnabled),
    musicTrackIds: cleanTrackIds,
    ...(input.flowerDesign !== undefined ? { flowerDesign: input.flowerDesign } : {}),
    ...gift,
    ...(input.voiceNoteId !== undefined
      ? {
          voiceNoteId: input.voiceNoteId || '',
          voiceNoteMimeType: input.voiceNoteId
            ? (input.voiceNoteMimeType || 'audio/webm').slice(0, 80)
            : '',
        }
      : {}),
    ...(input.voiceNoteUrl !== undefined
      ? {
          voiceNoteUrl: input.voiceNoteUrl.startsWith('https://') ? input.voiceNoteUrl : '',
          voiceNoteStoragePath: input.voiceNoteUrl.startsWith('https://')
            ? (input.voiceNoteStoragePath || '').slice(0, 500)
            : '',
        }
      : {}),
    ...(input.voiceNoteId !== undefined || input.voiceNoteUrl !== undefined
      ? {
          voiceNoteDurationSec:
            (input.voiceNoteId || input.voiceNoteUrl?.startsWith('https://'))
              ? Math.min(Math.max(Number(input.voiceNoteDurationSec || 0), 0), 3600)
              : 0,
        }
      : {}),
    updatedAt: serverTimestamp(),
  };

  if (input.status === 'active' && !existing.publishedAt) {
    updates.publishedAt = serverTimestamp();
  }

  try {
    await updateDoc(doc(db, 'letters', letterId), updates);
    const activeVnId =
      input.voiceNoteId !== undefined ? input.voiceNoteId : existing.voiceNoteId || '';
    if (activeVnId) {
      await setVoiceNoteVisibility(activeVnId, input.status === 'active');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setLetterStatus(
  letterId: string,
  status: LetterStatus,
  alreadyPublished: boolean
): Promise<void> {
  const path = `letters/${letterId}`;
  const updates: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (status === 'active' && !alreadyPublished) {
    updates.publishedAt = serverTimestamp();
  }
  try {
    await updateDoc(doc(db, 'letters', letterId), updates);
    const snap = await getDoc(doc(db, 'letters', letterId));
    const vnId = snap.exists() ? ((snap.data() as LetterRecord).voiceNoteId || '') : '';
    if (vnId) {
      await setVoiceNoteVisibility(vnId, status === 'active');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadVoiceNoteForLetter(
  letterId: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ url: string; storagePath: string }> {
  const safeName = sanitizeFilename(file.name || 'voicenote.webm');
  const storagePath = `voicenotes/${letterId}/${Date.now()}_${safeName}`;
  const url = await uploadFileWithProgress(storagePath, file, onProgress);
  return { url, storagePath };
}

export async function removeVoiceNoteObject(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // Ignore missing object cleanup errors
  }
}

export async function deleteLetter(letterId: string): Promise<void> {
  const path = `letters/${letterId}`;
  let vnPath = '';
  let vnId = '';
  try {
    const snap = await getDoc(doc(db, 'letters', letterId));
    if (snap.exists()) {
      const data = snap.data() as LetterRecord;
      vnPath = (data.voiceNoteStoragePath || '').trim();
      vnId = (data.voiceNoteId || '').trim();
    }
  } catch {
    // Proceed with delete
  }
  try {
    await deleteDoc(doc(db, 'letters', letterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  if (vnPath) {
    await removeVoiceNoteObject(vnPath);
  }
  if (vnId) {
    await deleteVoiceNoteRecord(vnId);
  }
}

// ============================================================
// FEEDBACK (Split Collection: feedback + publicFeedback)
// ============================================================

export interface SubmitFeedbackInput {
  letterId: string;
  recipientName: string;
  letterTitle: string;
  displayName: string;
  message: string;
  visibility: FeedbackVisibility;
  voiceNoteFile?: File | null;
  voiceNoteDurationSec?: number;
  onProgress?: (pct: number) => void;
}

export async function submitRecipientFeedback(input: SubmitFeedbackInput): Promise<void> {
  const feedbackId = generateDocumentId('fb');
  const path = `feedback/${feedbackId}`;
  const cleanName = input.displayName.trim().slice(0, LIMITS.feedbackNameMax) || 'Anonymous';
  const cleanMessage = input.message.trim().slice(0, LIMITS.feedbackMessageMax);
  const hasVoiceFile = Boolean(input.voiceNoteFile);

  if (!hasVoiceFile && cleanMessage.length < LIMITS.feedbackMessageMin) {
    throw new Error('Silakan tulis pesan singkat atau rekam voice note sebelum mengirim.');
  }

  try {
    if (input.voiceNoteFile) {
      input.onProgress?.(5);
      const encoded = await prepareVoiceNoteChunks(
        input.voiceNoteFile,
        input.voiceNoteDurationSec || 0
      );
      input.onProgress?.(12);
      const feedbackRef = doc(db, 'feedback', feedbackId);
      await saveFeedbackWithVoiceNote(
        feedbackRef,
        {
          feedbackId,
          letterId: input.letterId,
          recipientName: input.recipientName.trim().slice(0, LIMITS.recipientNameMax),
          letterTitle: input.letterTitle.trim().slice(0, LIMITS.letterTitleMax),
          displayName: cleanName,
          message: cleanMessage,
          voiceNoteId: encoded.voiceNoteId,
          voiceNoteDurationSec: encoded.durationSec,
          voiceNoteMimeType: encoded.mimeType,
          visibility: input.visibility,
          moderationStatus: 'pending',
          createdAt: serverTimestamp(),
        },
        encoded,
        input.onProgress
      );
      return;
    }

    await setDoc(doc(db, 'feedback', feedbackId), {
      feedbackId,
      letterId: input.letterId,
      recipientName: input.recipientName.trim().slice(0, LIMITS.recipientNameMax),
      letterTitle: input.letterTitle.trim().slice(0, LIMITS.letterTitleMax),
      displayName: cleanName,
      message: cleanMessage,
      visibility: input.visibility,
      moderationStatus: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAdminFeedback(): Promise<FeedbackRecord[]> {
  const path = 'feedback';
  try {
    const q = query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FeedbackRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Atomically updates moderation status on /feedback/{id}, toggles voice note
 * visibility, and syncs /publicFeedback/{id} so private feedback is NEVER exposed.
 */
export async function moderateFeedbackItem(
  item: FeedbackRecord,
  newStatus: ModerationStatus
): Promise<void> {
  const path = `feedback/${item.feedbackId}`;
  try {
    const batch = writeBatch(db);
    const fbRef = doc(db, 'feedback', item.feedbackId);
    const pubRef = doc(db, 'publicFeedback', item.feedbackId);

    batch.update(fbRef, { moderationStatus: newStatus });

    const shouldBePublic = item.visibility === 'public' && newStatus === 'approved';

    if (item.voiceNoteId) {
      batch.update(doc(db, 'voiceNotes', item.voiceNoteId), { isPublic: shouldBePublic });
    }

    if (shouldBePublic) {
      batch.set(pubRef, {
        feedbackId: item.feedbackId,
        displayName: item.displayName || 'Anonymous',
        message: item.message,
        ...(item.voiceNoteId
          ? {
              voiceNoteId: item.voiceNoteId,
              voiceNoteDurationSec: item.voiceNoteDurationSec || 0,
              voiceNoteMimeType: item.voiceNoteMimeType || 'audio/webm',
            }
          : {}),
        createdAt: item.createdAt ?? serverTimestamp(),
        approvedAt: serverTimestamp(),
      });
    } else {
      batch.delete(pubRef);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFeedbackItem(item: FeedbackRecord): Promise<void> {
  const path = `feedback/${item.feedbackId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'feedback', item.feedbackId));
    batch.delete(doc(db, 'publicFeedback', item.feedbackId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  if (item.voiceNoteId) {
    await deleteVoiceNoteRecord(item.voiceNoteId);
  }
}

export interface PublicFeedbackPage {
  items: PublicFeedbackRecord[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchPublicFeedbackPage(
  pageSize = 9,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<PublicFeedbackPage> {
  const path = 'publicFeedback';
  try {
    const constraints = cursor
      ? [orderBy('createdAt', 'desc'), startAfter(cursor), limit(pageSize + 1)]
      : [orderBy('createdAt', 'desc'), limit(pageSize + 1)];
    const q = query(collection(db, 'publicFeedback'), ...constraints);
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > pageSize;
    const docs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    return {
      items: docs.map((d) => d.data() as PublicFeedbackRecord),
      lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
      hasMore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ============================================================
// MUSIC LIBRARY (Firestore + Firebase Storage)
// ============================================================

export async function listAllMusicAdmin(): Promise<MusicTrackRecord[]> {
  const path = 'music';
  try {
    const q = query(collection(db, 'music'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MusicTrackRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listActiveMusicTracksByIds(trackIds: string[]): Promise<MusicTrackRecord[]> {
  const cleanIds = trackIds.filter((id) => ID_PATTERN.test(id));
  if (cleanIds.length === 0) return [];
  const path = 'music';
  try {
    const q = query(collection(db, 'music'), where('isActive', '==', true), limit(100));
    const snap = await getDocs(q);
    const byId = new Map<string, MusicTrackRecord>();
    snap.docs.forEach((d) => {
      const data = d.data() as MusicTrackRecord;
      byId.set(data.musicId, data);
    });
    return cleanIds.map((id) => byId.get(id)).filter((t): t is MusicTrackRecord => Boolean(t));
  } catch (error) {
    console.warn('Could not load soundtrack:', error);
    return [];
  }
}

function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const d = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
      URL.revokeObjectURL(url);
      resolve(Math.min(Math.max(d, 0), 3600));
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    audio.src = url;
  });
}

function sanitizeFilename(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9._-]/g, '_').slice(0, 80);
}

export interface UploadMusicInput {
  title: string;
  artist: string;
  audioFile: File;
  coverFile?: File | null;
  isActive: boolean;
  onProgress?: (pct: number) => void;
}

function uploadFileWithProgress(
  storagePath: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const fileRef = ref(storage, storagePath);
    const task = uploadBytesResumable(fileRef, file, {
      contentType: file.type || undefined,
    });
    task.on(
      'state_changed',
      (snap: UploadTaskSnapshot) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function uploadMusicTrack(input: UploadMusicInput): Promise<MusicTrackRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Administrator sign-in is required.');

  const musicId = generateDocumentId('trk');
  const safeAudioName = sanitizeFilename(input.audioFile.name);
  const audioStoragePath = `music/${musicId}/${safeAudioName}`;

  const durationSec = await getAudioDuration(input.audioFile);
  const audioUrl = await uploadFileWithProgress(audioStoragePath, input.audioFile, (pct) => {
    input.onProgress?.(input.coverFile ? Math.round(pct * 0.8) : pct);
  });

  let coverStoragePath = '';
  let coverUrl = '';
  if (input.coverFile) {
    const safeCoverName = sanitizeFilename(input.coverFile.name);
    coverStoragePath = `covers/${musicId}/${safeCoverName}`;
    coverUrl = await uploadFileWithProgress(coverStoragePath, input.coverFile, (pct) => {
      input.onProgress?.(80 + Math.round(pct * 0.2));
    });
  }

  const path = `music/${musicId}`;
  const docData = {
    musicId,
    title: input.title.trim().slice(0, LIMITS.musicTitleMax),
    artist: input.artist.trim().slice(0, LIMITS.musicArtistMax),
    audioUrl,
    audioStoragePath,
    coverUrl,
    coverStoragePath,
    durationSec,
    isActive: Boolean(input.isActive),
    ownerId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'music', musicId), docData);
    const saved = await getDoc(doc(db, 'music', musicId));
    return saved.data() as MusicTrackRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMusicTrack(
  musicId: string,
  updates: { title: string; artist: string; isActive: boolean; newCoverFile?: File | null },
  previousCoverPath?: string
): Promise<void> {
  const path = `music/${musicId}`;
  let coverUrl: string | undefined;
  let coverStoragePath: string | undefined;

  if (updates.newCoverFile) {
    const safeCoverName = sanitizeFilename(updates.newCoverFile.name);
    coverStoragePath = `covers/${musicId}/${safeCoverName}`;
    coverUrl = await uploadFileWithProgress(coverStoragePath, updates.newCoverFile);
    if (previousCoverPath && previousCoverPath !== coverStoragePath) {
      try {
        await deleteObject(ref(storage, previousCoverPath));
      } catch {
        // Ignore cleanup errors on orphaned old cover
      }
    }
  }

  try {
    await updateDoc(doc(db, 'music', musicId), {
      title: updates.title.trim().slice(0, LIMITS.musicTitleMax),
      artist: updates.artist.trim().slice(0, LIMITS.musicArtistMax),
      isActive: Boolean(updates.isActive),
      ...(coverUrl !== undefined ? { coverUrl, coverStoragePath } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMusicTrack(track: MusicTrackRecord): Promise<void> {
  const path = `music/${track.musicId}`;
  try {
    await deleteDoc(doc(db, 'music', track.musicId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  if (track.audioStoragePath) {
    try {
      await deleteObject(ref(storage, track.audioStoragePath));
    } catch {
      // Ignore if file was already removed from Storage
    }
  }
  if (track.coverStoragePath) {
    try {
      await deleteObject(ref(storage, track.coverStoragePath));
    } catch {
      // Ignore if file was already removed from Storage
    }
  }
}
