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
  type WriteBatch,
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
    throw new Error('Ukuran voice note maksimal 2.5 MB (rekam langsung biar ukurannya pas & jernih).');
  }

  const buffer = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += LIMITS.voiceNoteChunkChars) {
    chunks.push(base64.slice(i, i + LIMITS.voiceNoteChunkChars));
  }

  if (chunks.length === 0 || chunks.length > LIMITS.voiceNoteMaxChunks) {
    throw new Error('Voice note terlalu besar untuk disimpan. Coba rekam lebih singkat.');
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
 * Adds voice note metadata + chunk docs into an existing WriteBatch so
 * creation is 100% atomic with its parent feedback or letter save.
 */
export function stageVoiceNoteInBatch(
  batch: WriteBatch,
  encoded: EncodedVoiceNote,
  ownerType: 'letter' | 'feedback',
  refId: string,
  isPublic: boolean
): void {
  const metaRef = doc(db, 'voiceNotes', encoded.voiceNoteId);
  batch.set(metaRef, {
    voiceNoteId: encoded.voiceNoteId,
    ownerType,
    refId,
    mimeType: encoded.mimeType,
    durationSec: encoded.durationSec,
    totalChunks: encoded.totalChunks,
    totalBytes: encoded.totalBytes,
    isPublic,
    createdAt: serverTimestamp(),
  });

  encoded.chunks.forEach((data, index) => {
    const chunkRef = doc(db, 'voiceNotes', encoded.voiceNoteId, 'chunks', String(index));
    batch.set(chunkRef, {
      index,
      data,
    });
  });
}

/**
 * Saves an admin letter voice note directly into Firestore chunks (zero Firebase Storage dependency).
 */
export async function saveLetterVoiceNote(
  letterId: string,
  file: File,
  durationSec: number,
  isPublic: boolean,
  onProgress?: (pct: number) => void
): Promise<EncodedVoiceNote> {
  onProgress?.(15);
  const encoded = await prepareVoiceNoteChunks(file, durationSec);
  onProgress?.(40);
  const path = `voiceNotes/${encoded.voiceNoteId}`;
  try {
    const batch = writeBatch(db);
    stageVoiceNoteInBatch(batch, encoded, 'letter', letterId, isPublic);
    await batch.commit();
    onProgress?.(100);
    return encoded;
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
    const batch = writeBatch(db);
    chunksSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'voiceNotes', voiceNoteId));
    await batch.commit();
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
