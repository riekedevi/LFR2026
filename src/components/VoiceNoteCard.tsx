import React from 'react';
import { Loader2, Mic, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import {
  FAREWELL_LINE,
  SIGNATURE_CLOSING,
  SIGNATURE_NAME,
  SIGNATURE_POSTSCRIPT,
  formatEditorialDate,
} from '../lib/constants';
import { sanitizeExternalUrl } from '../lib/crypto';
import type { LetterRecord } from '../types';

interface VoiceNoteCardProps {
  letter: Pick<
    LetterRecord,
    | 'recipientName'
    | 'senderName'
    | 'letterTitle'
    | 'voiceNoteUrl'
    | 'voiceNoteDurationSec'
    | 'publishedAt'
    | 'createdAt'
  >;
  previewMode?: boolean;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function VoiceNoteCard({ letter, previewMode = false }: VoiceNoteCardProps) {
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(letter.voiceNoteDurationSec || 0);
  const [playbackRate, setPlaybackRate] = React.useState<1 | 1.25 | 1.5>(1);
  const [muted, setMuted] = React.useState(false);

  const safeUrl = sanitizeExternalUrl(letter.voiceNoteUrl);
  if (!safeUrl) return null;

  const dateLabel = formatEditorialDate(letter.publishedAt ?? letter.createdAt ?? new Date());
  const maxDuration = duration > 0 ? duration : letter.voiceNoteDurationSec || 1;

  const handleTogglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }
    setErrorMsg('');
    setIsLoading(true);
    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setErrorMsg('Voice note could not start. Tap play again to retry.');
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    setCurrentTime(next);
    if (audioRef.current) {
      audioRef.current.currentTime = next;
    }
  };

  const cycleSpeed = () => {
    const next: 1 | 1.25 | 1.5 =
      playbackRate === 1 ? 1.25 : playbackRate === 1.25 ? 1.5 : 1;
    setPlaybackRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (audioRef.current) {
      audioRef.current.muted = next;
    }
  };

  const progressPct = Math.min(100, Math.max(0, (currentTime / maxDuration) * 100));

  return (
    <article
      className={`paper-surface relative w-full max-w-[740px] mx-auto border border-[#FFADC9] rounded-[2px] px-7 py-10 sm:px-14 sm:py-16 shadow-[0_24px_60px_-32px_rgba(245,27,110,0.2)] ${
        previewMode ? '' : 'animate-fade-rise'
      }`}
    >
      {/* Never autoplays */}
      <audio
        ref={audioRef}
        src={safeUrl}
        preload="metadata"
        autoPlay={false}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setIsLoading(false);
          setIsPlaying(false);
          setErrorMsg('Voice note audio could not be loaded.');
        }}
      />

      <header className="mb-10 pb-8 border-b border-[#FFADC9]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#AD3865] mb-6">
          <span>
            From {letter.senderName || 'Rieke Devi'}
            <span className="mx-2" aria-hidden="true">·</span>
            To {letter.recipientName || 'You'}
          </span>
          <span className="tabular-nums">{dateLabel}</span>
        </div>

        <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.2] text-[#4A0D25] [text-wrap:balance]">
          {letter.letterTitle || 'A voice note from Rieke'}
        </h2>
        <p className="font-serif italic text-lg text-[#872249] mt-2">
          Tekan play untuk mendengarkan langsung suara dari {letter.senderName || 'Rieke Devi'}.
        </p>
      </header>

      {/* Tactile Pink Voice Note Player */}
      <div className="bg-[#FFD4E5]/70 border border-[#FF8FB8] rounded-[2px] px-6 py-7 sm:px-8 sm:py-8">
        <div className="flex items-center gap-5">
          <button
            type="button"
            aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
            onClick={handleTogglePlay}
            className="w-16 h-16 rounded-full bg-[#F51B6E] text-white flex items-center justify-center shrink-0 hover:bg-[#D1125C] active:scale-[0.98] transition-all shadow-[0_12px_26px_-10px_rgba(245,27,110,0.75)]"
          >
            {isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-6 h-6" />
            ) : (
              <Play className="w-6 h-6 ml-0.5" />
            )}
          </button>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-[#4A0D25] min-w-0">
                <Mic className="w-4 h-4 text-[#F51B6E] shrink-0" />
                <span className="truncate">
                  {isPlaying ? 'Playing voice note...' : 'Voice note for you'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  className="px-2 py-1 text-[11px] font-medium tabular-nums text-[#872249] border border-[#FF8FB8] bg-[#FFFFFF] rounded-[2px] hover:border-[#F51B6E] transition-colors"
                >
                  {playbackRate}x
                </button>
                <button
                  type="button"
                  aria-label={muted ? 'Unmute voice note' : 'Mute voice note'}
                  onClick={toggleMute}
                  className="p-1.5 text-[#872249] hover:text-[#4A0D25] transition-colors"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="relative h-2 bg-[#FFADC9] rounded-full overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-[#F51B6E] rounded-full transition-all duration-100"
                  style={{ width: `${progressPct}%` }}
                />
                <input
                  type="range"
                  aria-label="Seek voice note"
                  min={0}
                  max={maxDuration}
                  step={0.2}
                  value={Math.min(currentTime, maxDuration)}
                  onChange={handleSeek}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#AD3865] tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration || letter.voiceNoteDurationSec || 0)}</span>
              </div>
            </div>
          </div>
        </div>

        {errorMsg ? (
          <p className="mt-4 text-xs text-[#C40E4D]">{errorMsg}</p>
        ) : null}
      </div>

      {/* Exact Immutable Closing Signature */}
      <footer className="mt-14 pt-8 border-t border-[#FFADC9]">
        <div className="font-hand text-[#4A0D25] space-y-1">
          <p className="text-2xl sm:text-[26px] leading-snug text-[#751A3E]">
            {SIGNATURE_CLOSING}
          </p>
          <p className="text-4xl sm:text-[44px] leading-tight pt-1">
            {SIGNATURE_NAME}
          </p>
          <p className="text-xl sm:text-2xl text-[#F51B6E] pt-0.5">
            {SIGNATURE_POSTSCRIPT}
          </p>
        </div>

        <p className="mt-10 font-serif italic text-lg sm:text-xl text-[#872249] tracking-wide">
          {FAREWELL_LINE}
        </p>
      </footer>
    </article>
  );
}
