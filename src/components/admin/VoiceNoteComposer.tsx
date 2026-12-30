import React from 'react';
import { Loader2, Mic, Pause, Play, Square, Trash2, Upload } from 'lucide-react';
import { LIMITS } from '../../lib/constants';
import { sanitizeExternalUrl } from '../../lib/crypto';
import { formatAudioTime, loadVoiceNoteBlobUrl } from '../../lib/voiceNote';

export interface VoiceNoteDraft {
  pendingFile: File | null;
  pendingDurationSec: number;
  removeExisting: boolean;
}

interface VoiceNoteComposerProps {
  existingVoiceNoteId?: string;
  existingMimeType?: string;
  existingUrl?: string;
  existingDurationSec?: number;
  draft: VoiceNoteDraft;
  onChange: (next: VoiceNoteDraft) => void;
  title?: string;
  description?: string;
  emptyText?: string;
  compact?: boolean;
}

export function VoiceNoteComposer({
  existingVoiceNoteId = '',
  existingMimeType = '',
  existingUrl = '',
  existingDurationSec = 0,
  draft,
  onChange,
  title = 'Voice Note Version',
  description = 'Rekam langsung atau upload file audio (maks 2.5 MB) agar penerima bisa memilih Versi Ketikan atau Versi Voicenote.',
  emptyText = 'Belum ada voice note. Jika dikosongkan, penerima hanya melihat surat versi ketikan.',
  compact = false,
}: VoiceNoteComposerProps) {
  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const timerRef = React.useRef<number | null>(null);
  const previewAudioRef = React.useRef<HTMLAudioElement>(null);

  const [recording, setRecording] = React.useState(false);
  const [recordSeconds, setRecordSeconds] = React.useState(0);
  const [recError, setRecError] = React.useState('');
  const [pendingObjectUrl, setPendingObjectUrl] = React.useState('');
  const [existingResolvedUrl, setExistingResolvedUrl] = React.useState('');
  const [loadingExisting, setLoadingExisting] = React.useState(false);
  const [playingPreview, setPlayingPreview] = React.useState(false);

  React.useEffect(() => {
    if (!draft.pendingFile) {
      setPendingObjectUrl('');
      return;
    }
    const url = URL.createObjectURL(draft.pendingFile);
    setPendingObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [draft.pendingFile]);

  React.useEffect(() => {
    let active = true;
    if (draft.pendingFile || draft.removeExisting) {
      setExistingResolvedUrl('');
      setLoadingExisting(false);
      return;
    }
    if (existingVoiceNoteId) {
      setLoadingExisting(true);
      void loadVoiceNoteBlobUrl(
        existingVoiceNoteId,
        existingMimeType,
        existingDurationSec
      ).then((loaded) => {
        if (!active) return;
        setLoadingExisting(false);
        setExistingResolvedUrl(loaded?.url || sanitizeExternalUrl(existingUrl));
      });
      return () => {
        active = false;
      };
    }
    setExistingResolvedUrl(sanitizeExternalUrl(existingUrl));
    setLoadingExisting(false);
    return () => {
      active = false;
    };
  }, [
    draft.pendingFile,
    draft.removeExisting,
    existingVoiceNoteId,
    existingMimeType,
    existingDurationSec,
    existingUrl,
  ]);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore cleanup
        }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopTimerAndStream = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const handleStartRecord = async () => {
    setRecError('');
    setPlayingPreview(false);
    previewAudioRef.current?.pause();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setRecError(
        'Browser ini belum mendukung rekaman suara langsung. Silakan upload file audio sebagai gantinya.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const mimeType =
        candidates.find((type) => {
          try {
            return MediaRecorder.isTypeSupported(type);
          } catch {
            return false;
          }
        }) || '';

      let recorder: MediaRecorder;
      try {
        // 24 kbps keeps voice notes super crisp while staying compact for Firestore chunks
        recorder = new MediaRecorder(stream, {
          ...(mimeType ? { mimeType } : {}),
          audioBitsPerSecond: 24000,
        });
      } catch {
        recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
      }

      recorderRef.current = recorder;
      const startedAt = Date.now();
      setRecordSeconds(0);
      setRecording(true);

      timerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setRecordSeconds(elapsed);
        if (elapsed >= LIMITS.voiceNoteMaxDurationSec && recorder.state !== 'inactive') {
          recorder.stop();
        }
      }, 250);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const finalDuration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        stopTimerAndStream();
        setRecording(false);

        const rawType = recorder.mimeType || mimeType || 'audio/webm';
        const cleanType = rawType.split(';')[0] || 'audio/webm';
        const ext = cleanType.includes('mp4')
          ? 'm4a'
          : cleanType.includes('ogg')
          ? 'ogg'
          : 'webm';
        const blob = new Blob(chunksRef.current, { type: cleanType });

        if (blob.size < 200) {
          setRecError('Rekaman terlalu singkat. Coba tekan rekam lalu bicara minimal 1 detik.');
          return;
        }
        if (blob.size > LIMITS.voiceNoteMaxBytes) {
          setRecError('Ukuran rekaman melebihi batas 2.5 MB. Coba rekam lebih singkat.');
          return;
        }

        const file = new File([blob], `voicenote_${Date.now()}.${ext}`, { type: cleanType });
        onChange({
          pendingFile: file,
          pendingDurationSec: Math.min(finalDuration, LIMITS.voiceNoteMaxDurationSec),
          removeExisting: false,
        });
      };

      recorder.start(1000);
    } catch {
      stopTimerAndStream();
      setRecording(false);
      setRecError(
        'Izin mikrofon ditolak atau tidak tersedia. Aktifkan izin mikrofon atau upload file audio.'
      );
    }
  };

  const handleStopRecord = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRecError('');
    setPlayingPreview(false);
    previewAudioRef.current?.pause();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > LIMITS.voiceNoteMaxBytes) {
      setRecError(
        'Ukuran file voice note maksimal 2.5 MB agar cepat dibuka dan aman tersimpan. Gunakan rekaman langsung atau kompres audio.'
      );
      return;
    }
    if (file.size <= 0) {
      setRecError('File audio kosong. Pilih file lain.');
      return;
    }

    const probeUrl = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = 'metadata';
    const done = (dur: number) => {
      URL.revokeObjectURL(probeUrl);
      onChange({
        pendingFile: file,
        pendingDurationSec: Math.min(Math.max(dur, 0), LIMITS.voiceNoteMaxDurationSec),
        removeExisting: false,
      });
    };
    probe.onloadedmetadata = () => {
      const d = Number.isFinite(probe.duration) ? Math.round(probe.duration) : 0;
      done(d);
    };
    probe.onerror = () => done(0);
    probe.src = probeUrl;
  };

  const handleRemove = () => {
    previewAudioRef.current?.pause();
    setPlayingPreview(false);
    setRecError('');
    onChange({
      pendingFile: null,
      pendingDurationSec: 0,
      removeExisting: true,
    });
  };

  const activePreviewUrl = pendingObjectUrl || existingResolvedUrl;
  const activeDuration = draft.pendingFile
    ? draft.pendingDurationSec
    : !draft.removeExisting
    ? existingDurationSec
    : 0;
  const hasSavedIndicator =
    !draft.pendingFile && !draft.removeExisting && Boolean(existingVoiceNoteId || sanitizeExternalUrl(existingUrl));

  const togglePreview = () => {
    const el = previewAudioRef.current;
    if (!el || !activePreviewUrl) return;
    if (playingPreview) {
      el.pause();
      setPlayingPreview(false);
      return;
    }
    el.play()
      .then(() => setPlayingPreview(true))
      .catch(() => setPlayingPreview(false));
  };

  return (
    <div className={compact ? 'space-y-3' : 'pt-5 border-t border-[#FFADC9] space-y-4'}>
      {!compact ? (
        <div>
          <p className="text-sm font-medium text-[#4A0D25] flex items-center gap-2">
            <Mic className="w-4 h-4 text-[#F51B6E]" />
            {title} <span className="text-xs font-normal text-[#AD3865]">(opsional)</span>
          </p>
          <p className="text-xs text-[#AD3865] mt-0.5">{description}</p>
        </div>
      ) : null}

      <div className="bg-[#FFE8F1]/85 border border-[#FFADC9] rounded-[2px] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {!recording ? (
            <button
              type="button"
              onClick={() => void handleStartRecord()}
              className="px-4 py-2 text-xs font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors inline-flex items-center gap-1.5"
            >
              <Mic className="w-3.5 h-3.5" />
              {activePreviewUrl || hasSavedIndicator ? 'Rekam Ulang' : 'Rekam Voice Note'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecord}
              className="px-4 py-2 text-xs font-medium bg-[#C40E4D] text-white rounded-sm hover:bg-[#9E0B3E] transition-colors inline-flex items-center gap-1.5 animate-pulse"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop ({formatAudioTime(recordSeconds)})
            </button>
          )}

          <label className="px-4 py-2 text-xs font-medium border border-[#FF8FB8] bg-[#FFFFFF] text-[#4A0D25] rounded-sm hover:border-[#F51B6E] transition-colors inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#F51B6E]" />
            Upload Audio
            <input
              type="file"
              accept="audio/*"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {recError ? (
          <p className="text-xs text-[#C40E4D] bg-[#FFD6E6] border border-[#FF85B3] rounded-[2px] px-3 py-2">
            {recError}
          </p>
        ) : null}

        {loadingExisting ? (
          <div className="flex items-center gap-2 text-xs text-[#872249] bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] px-4 py-3">
            <Loader2 className="w-3.5 h-3.5 text-[#F51B6E] animate-spin" />
            Memuat voice note tersimpan...
          </div>
        ) : activePreviewUrl ? (
          <div className="flex items-center justify-between gap-3 bg-[#FFFFFF] border border-[#FF8FB8] rounded-[2px] px-4 py-3">
            <audio
              ref={previewAudioRef}
              src={activePreviewUrl}
              preload="metadata"
              onEnded={() => setPlayingPreview(false)}
              onError={() => setPlayingPreview(false)}
            />
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label={playingPreview ? 'Pause preview' : 'Play preview'}
                onClick={togglePreview}
                className="w-9 h-9 rounded-full bg-[#F51B6E] text-white flex items-center justify-center shrink-0 hover:bg-[#D1125C]"
              >
                {playingPreview ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 ml-0.5" />
                )}
              </button>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#4A0D25] truncate">
                  {draft.pendingFile
                    ? `Siap disimpan: ${draft.pendingFile.name}`
                    : 'Voice note tersimpan'}
                </p>
                <p className="text-[11px] text-[#AD3865] tabular-nums">
                  {activeDuration > 0 ? formatAudioTime(activeDuration) : 'Audio terlampir'}
                  {draft.pendingFile
                    ? ` · ${Math.max(1, Math.round(draft.pendingFile.size / 1024))} KB`
                    : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Hapus voice note"
              onClick={handleRemove}
              className="p-1.5 text-[#AD3865] hover:text-[#C40E4D] transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : hasSavedIndicator ? (
          <div className="flex items-center justify-between gap-3 bg-[#FFFFFF] border border-[#FF8FB8] rounded-[2px] px-4 py-3 text-xs text-[#872249]">
            <span>Voice note tersimpan.</span>
            <button
              type="button"
              onClick={handleRemove}
              className="text-[#C40E4D] hover:underline"
            >
              Hapus
            </button>
          </div>
        ) : (
          <p className="text-xs text-[#AD3865]">{emptyText}</p>
        )}
      </div>
    </div>
  );
}
