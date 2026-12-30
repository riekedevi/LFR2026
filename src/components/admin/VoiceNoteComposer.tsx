import React from 'react';
import { Mic, Pause, Play, Square, Trash2, Upload } from 'lucide-react';
import { LIMITS } from '../../lib/constants';
import { sanitizeExternalUrl } from '../../lib/crypto';

export interface VoiceNoteDraft {
  pendingFile: File | null;
  pendingDurationSec: number;
  removeExisting: boolean;
}

interface VoiceNoteComposerProps {
  existingUrl?: string;
  existingDurationSec?: number;
  draft: VoiceNoteDraft;
  onChange: (next: VoiceNoteDraft) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function VoiceNoteComposer({
  existingUrl = '',
  existingDurationSec = 0,
  draft,
  onChange,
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
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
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
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setRecError('Recording is not supported in this browser. Please upload an audio file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      const startedAt = Date.now();
      setRecordSeconds(0);
      setRecording(true);

      timerRef.current = window.setInterval(() => {
        setRecordSeconds(Math.floor((Date.now() - startedAt) / 1000));
      }, 250);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const finalDuration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        stopTimerAndStream();
        setRecording(false);
        const type = recorder.mimeType || 'audio/webm';
        const ext = type.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(chunksRef.current, { type });
        const file = new File([blob], `voicenote_${Date.now()}.${ext}`, { type });
        onChange({
          pendingFile: file,
          pendingDurationSec: Math.min(finalDuration, 3600),
          removeExisting: false,
        });
      };

      recorder.start();
    } catch {
      stopTimerAndStream();
      setRecording(false);
      setRecError('Microphone permission was denied. Allow microphone access or upload an audio file instead.');
    }
  };

  const handleStopRecord = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRecError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > LIMITS.audioMaxBytes) {
      setRecError('Voice note file must be 25 MB or smaller.');
      return;
    }
    const probeUrl = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const d = Number.isFinite(probe.duration) ? Math.round(probe.duration) : 0;
      URL.revokeObjectURL(probeUrl);
      onChange({
        pendingFile: file,
        pendingDurationSec: Math.min(Math.max(d, 0), 3600),
        removeExisting: false,
      });
    };
    probe.onerror = () => {
      URL.revokeObjectURL(probeUrl);
      onChange({
        pendingFile: file,
        pendingDurationSec: 0,
        removeExisting: false,
      });
    };
    probe.src = probeUrl;
  };

  const handleRemove = () => {
    previewAudioRef.current?.pause();
    setPlayingPreview(false);
    onChange({
      pendingFile: null,
      pendingDurationSec: 0,
      removeExisting: true,
    });
  };

  const activePreviewUrl =
    pendingObjectUrl || (!draft.removeExisting ? sanitizeExternalUrl(existingUrl) : '');
  const activeDuration = draft.pendingFile
    ? draft.pendingDurationSec
    : !draft.removeExisting
    ? existingDurationSec
    : 0;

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
    <div className="pt-5 border-t border-[#FFADC9] space-y-4">
      <div>
        <p className="text-sm font-medium text-[#4A0D25] flex items-center gap-2">
          <Mic className="w-4 h-4 text-[#F51B6E]" />
          Voice Note Version <span className="text-xs font-normal text-[#AD3865]">(optional)</span>
        </p>
        <p className="text-xs text-[#AD3865] mt-0.5">
          Record directly or upload an audio file so recipients can choose between Versi Ketikan and Versi Voicenote.
        </p>
      </div>

      <div className="bg-[#FFE8F1]/80 border border-[#FFADC9] rounded-[2px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {!recording ? (
            <button
              type="button"
              onClick={() => void handleStartRecord()}
              className="px-4 py-2 text-xs font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors inline-flex items-center gap-1.5"
            >
              <Mic className="w-3.5 h-3.5" />
              {activePreviewUrl ? 'Record Again' : 'Record Voice Note'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecord}
              className="px-4 py-2 text-xs font-medium bg-[#C40E4D] text-white rounded-sm hover:bg-[#9E0B3E] transition-colors inline-flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop Recording ({formatTime(recordSeconds)})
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

        {activePreviewUrl ? (
          <div className="flex items-center justify-between gap-3 bg-[#FFFFFF] border border-[#FF8FB8] rounded-[2px] px-4 py-3">
            <audio
              ref={previewAudioRef}
              src={activePreviewUrl}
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
                    ? `Ready to save: ${draft.pendingFile.name}`
                    : 'Saved voice note'}
                </p>
                <p className="text-[11px] text-[#AD3865] tabular-nums">
                  {activeDuration > 0 ? formatTime(activeDuration) : 'Audio attached'}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Remove voice note"
              onClick={handleRemove}
              className="p-1.5 text-[#AD3865] hover:text-[#C40E4D] transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <p className="text-xs text-[#AD3865]">
            No voice note attached. If left empty, recipients will only see the written letter.
          </p>
        )}
      </div>
    </div>
  );
}
