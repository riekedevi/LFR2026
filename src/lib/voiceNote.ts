import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { LIMITS } from './constants';
import { generateShareToken } from './crypto';
import type { VoiceNoteRecord } from '../types';

export interface EncodedVoiceNote {
  voiceNoteId: string;
  mimeType: string;
  durationSec: number;
  totalBytes: number;
  totalChunks: number;
  chunks: string[];
}

export function normalizeAudioMimeType(rawType?: string, fileName?: string): string {
  const cleaned = (rawType || '').trim().toLowerCase().split(';')[0].trim();
  if (cleaned.startsWith('audio/')) {
    return cleaned.slice(0, 80);
  }
  const lowerName = (fileName || '').toLowerCase();
  if (lowerName.endsWith('.mp3')) return 'audio/mpeg';
  if (lowerName.endsWith('.m4a') || lowerName.endsWith('.mp4')) return 'audio/mp4';
  if (lowerName.endsWith('.ogg') || lowerName.endsWith('.opus')) return 'audio/ogg';
  if (lowerName.endsWith('.wav')) return 'audio/wav';
  if (lowerName.endsWith('.aac')) return 'audio/aac';
  if (lowerName.endsWith('.webm')) return 'audio/webm';
  return 'audio/webm';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function prepareVoiceNoteChunks(
  file: File,
  durationSec: number
): Promise<EncodedVoiceNote> {
  if (file.size <= 0) {
    throw new Error('File audio kosong. Silakan rekam atau pilih file audio lain.');
  }
  if (file.size > LIMITS.voiceNoteMaxBytes) {
    throw new Error('Ukuran file voice note maksimal 10 MB. Coba kompres atau rekam lebih singkat.');
  }

  const buffer = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += LIMITS.voiceNoteChunkChars) {
    chunks.push(base64.slice(i, i + LIMITS.voiceNoteChunkChars));
  }

  if (chunks.length === 0 || chunks.length > LIMITS.voiceNoteMaxChunks) {
    throw new Error('Ukuran voice note melebihi batas 10 MB. Coba gunakan file lebih kecil.');
  }

  const mimeType = normalizeAudioMimeType(file.type, file.name);
  const safeDuration = Math.min(
    Math.max(Number.isFinite(durationSec) ? Math.round(durationSec) : 0, 0),
    LIMITS.voiceNoteMaxDurationSec
  );

  return {
    voiceNoteId: generateShareToken(28),
    mimeType,
    durationSec: safeDuration,
    totalBytes: file.size,
    totalChunks: chunks.length,
    chunks,
  };
}

/**
 * Saves an admin letter voice note in safe sequential batches (<= 4 chunks / ~2.4 MB per batch)
 * so files up to 10 MB never hit Firestore's 10 MiB single-batch payload limit.
 * Only flips uploadComplete/isPublic after EVERY chunk succeeds.
 */
export async function saveLetterVoiceNote(
  letterId: string,
  file: File,
  durationSec: number,
  isPublicWhenComplete: boolean,
  onProgress?: (pct: number) => void
): Promise<EncodedVoiceNote> {
  onProgress?.(5);
  const encoded = await prepareVoiceNoteChunks(file, durationSec);
  onProgress?.(12);

  const metaRef = doc(db, 'voiceNotes', encoded.voiceNoteId);
  const path = `voiceNotes/${encoded.voiceNoteId}`;
  const batchSize = LIMITS.voiceNoteBatchChunks;

  try {
    // Small voice note fits easily in 1 atomic batch
    if (encoded.totalChunks <= batchSize) {
      const batch = writeBatch(db);
      batch.set(metaRef, {
        voiceNoteId: encoded.voiceNoteId,
        ownerType: 'letter',
        refId: letterId,
        mimeType: encoded.mimeType,
        durationSec: encoded.durationSec,
        totalChunks: encoded.totalChunks,
        totalBytes: encoded.totalBytes,
        isPublic: isPublicWhenComplete,
        uploadComplete: true,
        createdAt: serverTimestamp(),
      });
      encoded.chunks.forEach((data, index) => {
        batch.set(doc(db, 'voiceNotes', encoded.voiceNoteId, 'chunks', String(index)), {
          index,
          data,
        });
      });
      await batch.commit();
      onProgress?.(100);
      return encoded;
    }

    // Large voice note (up to 10 MB): create metadata first (unpublished), then stream chunk batches
    const firstBatch = writeBatch(db);
    firstBatch.set(metaRef, {
      voiceNoteId: encoded.voiceNoteId,
      ownerType: 'letter',
      refId: letterId,
      mimeType: encoded.mimeType,
      durationSec: encoded.durationSec,
      totalChunks: encoded.totalChunks,
      totalBytes: encoded.totalBytes,
      isPublic: false,
      uploadComplete: false,
      createdAt: serverTimestamp(),
    });
    const firstSlice = encoded.chunks.slice(0, batchSize);
    firstSlice.forEach((data, idx) => {
      firstBatch.set(doc(db, 'voiceNotes', encoded.voiceNoteId, 'chunks', String(idx)), {
        index: idx,
        data,
      });
    });
    await firstBatch.commit();
    onProgress?.(Math.min(92, Math.round(12 + (firstSlice.length / encoded.totalChunks) * 80)));

    for (let start = batchSize; start < encoded.totalChunks; start += batchSize) {
      const end = Math.min(start + batchSize, encoded.totalChunks);
      const chunkBatch = writeBatch(db);
      for (let i = start; i < end; i++) {
        chunkBatch.set(doc(db, 'voiceNotes', encoded.voiceNoteId, 'chunks', String(i)), {
          index: i,
          data: encoded.chunks[i],
        });
      }
      if (end === encoded.totalChunks) {
        chunkBatch.update(metaRef, {
          uploadComplete: true,
          isPublic: isPublicWhenComplete,
        });
      }
      await chunkBatch.commit();
      onProgress?.(Math.min(99, Math.round(12 + (end / encoded.totalChunks) * 86)));
    }

    onProgress?.(100);
    return encoded;
  } catch (error) {
    // Clean up any partial chunks so nothing orphaned stays behind
    await deleteVoiceNoteRecord(encoded.voiceNoteId);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Atomically submits a recipient feedback doc + chunked voice note (up to 10 MB).
 * For small recordings (<= 3 chunks) uses a single atomic batch.
 * For larger files uses sequential batches locked with one-way uploadComplete: true.
 */
export async function saveFeedbackWithVoiceNote(
  feedbackRef: DocumentReference,
  feedbackPayload: Record<string, unknown>,
  encoded: EncodedVoiceNote,
  onProgress?: (pct: number) => void
): Promise<void> {
  const metaRef = doc(db, 'voiceNotes', encoded.voiceNoteId);
  const path = `voiceNotes/${encoded.voiceNoteId}`;
  const batchSize = LIMITS.voiceNoteBatchChunks;

  try {
    if (encoded.totalChunks <= 3) {
      const batch = writeBatch(db);
      batch.set(feedbackRef, feedbackPayload);
      batch.set(metaRef, {
        voiceNoteId: encoded.voiceNoteId,
        ownerType: 'feedback',
        refId: feedbackRef.id,
        mimeType: encoded.mimeType,
        durationSec: encoded.durationSec,
        totalChunks: encoded.totalChunks,
        totalBytes: encoded.totalBytes,
        isPublic: false,
        uploadComplete: true,
        createdAt: serverTimestamp(),
      });
      encoded.chunks.forEach((data, index) => {
        batch.set(doc(db, 'voiceNotes', encoded.voiceNoteId, 'chunks', String(index)), {
          index,
          data,
        });
      });
      await batch.commit();
      onProgress?.(100);
      return;
    }

    // Batch 0: feedback + metadata (uploadComplete: false) + first 3 chunks
    const initialCount = 3;
    const firstBatch = writeBatch(db);
    firstBatch.set(feedbackRef, feedbackPayload);
    firstBatch.set(metaRef, {
      voiceNoteId: encoded.voiceNoteId,
      ownerType: 'feedback',
      refId: feedbackRef.id,
      mimeType: encoded.mimeType,
      durationSec: encoded.durationSec,
      totalChunks: encoded.totalChunks,
      totalBytes: encoded.totalBytes,
      isPublic: false,
      uploadComplete: false,
      createdAt: serverTimestamp(),
    });
    for (let i = 0; i < initialCount; i++) {
      firstBatch.set(doc(db, 'voiceNotes', encoded.voiceNoteId, 'chunks', String(i)), {
        index: i,
        data: encoded.chunks[i],
      });
    }
    await firstBatch.commit();
    onProgress?.(Math.min(92, Math.round(10 + (initialCount / encoded.totalChunks) * 82)));

    // Subsequent batches: up to 4 chunks each, final batch locks uploadComplete = true
    for (let start = initialCount; start < encoded.totalChunks; start += batchSize) {
      const end = Math.min(start + batchSize, encoded.totalChunks);
      const chunkBatch = writeBatch(db);
      for (let i = start; i < end; i++) {
        chunkBatch.set(doc(db, 'voiceNotes', encoded.voiceNoteId, 'chunks', String(i)), {
          index: i,
          data: encoded.chunks[i],
        });
      }
      if (end === encoded.totalChunks) {
        chunkBatch.update(metaRef, { uploadComplete: true });
      }
      await chunkBatch.commit();
      onProgress?.(Math.min(99, Math.round(10 + (end / encoded.totalChunks) * 88)));
    }
    onProgress?.(100);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setVoiceNoteVisibility(
  voiceNoteId: string,
  isPublic: boolean
): Promise<void> {
  if (!voiceNoteId) return;
  try {
    await updateDoc(doc(db, 'voiceNotes', voiceNoteId), { isPublic });
  } catch {
    // Non-blocking if metadata doc does not exist
  }
}

export async function deleteVoiceNoteRecord(voiceNoteId?: string): Promise<void> {
  if (!voiceNoteId) return;
  try {
    const chunksSnap = await getDocs(collection(db, 'voiceNotes', voiceNoteId, 'chunks'));
    const docs = chunksSnap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'voiceNotes', voiceNoteId));
  } catch {
    try {
      await deleteDoc(doc(db, 'voiceNotes', voiceNoteId));
    } catch {
      // Ignore cleanup errors
    }
  }
}

// In-memory cache of loaded voice note blob URLs so switching tabs or re-rendering is instant
const blobUrlCache = new Map<string, { url: string; mimeType: string; durationSec: number }>();
const pendingLoads = new Map<
  string,
  Promise<{ url: string; mimeType: string; durationSec: number } | null>
>();

export async function loadVoiceNoteBlobUrl(
  voiceNoteId: string,
  fallbackMimeType?: string,
  fallbackDurationSec?: number
): Promise<{ url: string; mimeType: string; durationSec: number } | null> {
  if (!voiceNoteId) return null;
  const cached = blobUrlCache.get(voiceNoteId);
  if (cached) return cached;

  const inflight = pendingLoads.get(voiceNoteId);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      const metaSnap = await getDoc(doc(db, 'voiceNotes', voiceNoteId));
      if (!metaSnap.exists()) return null;
      const meta = metaSnap.data() as VoiceNoteRecord;

      const chunksQuery = query(
        collection(db, 'voiceNotes', voiceNoteId, 'chunks'),
        orderBy('index', 'asc')
      );
      const chunksSnap = await getDocs(chunksQuery);
      if (chunksSnap.empty) return null;

      const ordered = chunksSnap.docs
        .map((d) => d.data() as { index: number; data: string })
        .sort((a, b) => a.index - b.index);

      const fullBase64 = ordered.map((c) => c.data).join('');
      const bytes = base64ToUint8Array(fullBase64);
      const mimeType = normalizeAudioMimeType(meta.mimeType || fallbackMimeType);
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
      const url = URL.createObjectURL(blob);

      const result = {
        url,
        mimeType,
        durationSec: meta.durationSec || fallbackDurationSec || 0,
      };
      blobUrlCache.set(voiceNoteId, result);
      return result;
    } catch (error) {
      console.warn('Could not load voice note:', error);
      return null;
    } finally {
      pendingLoads.delete(voiceNoteId);
    }
  })();

  pendingLoads.set(voiceNoteId, task);
  return task;
}

export function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
