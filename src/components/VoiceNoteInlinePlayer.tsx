import React from 'react';
import { Loader2, Mic, Pause, Play } from 'lucide-react';
import { sanitizeExternalUrl } from '../lib/crypto';
import { formatAudioTime, loadVoiceNoteBlobUrl } from '../lib/voiceNote';

interface VoiceNoteInlinePlayerProps {
  voiceNoteId?: string;
  voiceNoteUrl?: string;
  mimeType?: string;
  durationSec?: number;
  label?: string;
}

export function VoiceNoteInlinePlayer({
  voiceNoteId,
  voiceNoteUrl,
  mimeType,
  durationSec = 0,
  label = 'Voice note',
}: VoiceNoteInlinePlayerProps) {
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const [resolvedUrl, setResolvedUrl] = React.useState<string>(() =>
    sanitizeExternalUrl(voiceNoteUrl)
  );
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(durationSec);
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    const safeExt = sanitizeExternalUrl(voiceNoteUrl);
    if (safeExt) {
      setResolvedUrl(safeExt);
    } else {
      setResolvedUrl('');
    }
    setDuration(durationSec);
    setCurrentTime(0);
    setIsPlaying(false);
    setErrorMsg('');
  }, [voiceNoteId, voiceNoteUrl, durationSec]);

  if (!voiceNoteId && !sanitizeExternalUrl(voiceNoteUrl)) {
    return null;
  }

  const maxDuration =
    Number.isFinite(duration) && duration > 0 ? duration : durationSec > 0 ? durationSec : 1;
  const progressPct = Math.min(100, Math.max(0, (currentTime / maxDuration) * 100));

  const handleTogglePlay = async () => {
    setErrorMsg('');
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    let playUrl = resolvedUrl;
    if (!playUrl && voiceNoteId) {
      setIsLoading(true);
      const loaded = await loadVoiceNoteBlobUrl(voiceNoteId, mimeType, durationSec);
      if (!loaded) {
        setIsLoading(false);
        setErrorMsg('Voice note tidak dapat dimuat.');
        return;
      }
      playUrl = loaded.url;
      setResolvedUrl(loaded.url);
      if (loaded.durationSec > 0) setDuration(loaded.durationSec);
      // Allow React to bind <audio src={playUrl}> before calling play()
      await new Promise((r) => window.setTimeout(r, 30));
    }

    const el = audioRef.current;
    if (!el || !playUrl) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setErrorMsg('Gagal memutar audio. Coba tekan play lagi.');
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

  return (
    <div className="bg-[#FFD4E5]/65 border border-[#FF8FB8] rounded-[2px] px-3.5 py-2.5 space-y-1.5">
      {resolvedUrl ? (
        <audio
          ref={audioRef}
          src={resolvedUrl}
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
            setErrorMsg('Audio tidak dapat dimuat.');
          }}
        />
      ) : null}

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={isPlaying ? `Pause ${label}` : `Play ${label}`}
          onClick={() => void handleTogglePlay()}
          className="w-8 h-8 rounded-full bg-[#F51B6E] text-white flex items-center justify-center shrink-0 hover:bg-[#D1125C] transition-colors"
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5 ml-0.5" />
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-[#4A0D25] inline-flex items-center gap-1 truncate">
              <Mic className="w-3 h-3 text-[#F51B6E] shrink-0" />
              {label}
            </span>
            <span className="text-[#AD3865] tabular-nums shrink-0">
              {formatAudioTime(currentTime)} / {formatAudioTime(duration || durationSec || 0)}
            </span>
          </div>

          <div className="relative h-1.5 bg-[#FFADC9] rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-[#F51B6E] rounded-full transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
            <input
              type="range"
              aria-label={`Seek ${label}`}
              min={0}
              max={maxDuration}
              step={0.1}
              value={Math.min(currentTime, maxDuration)}
              onChange={handleSeek}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {errorMsg ? <p className="text-[11px] text-[#C40E4D]">{errorMsg}</p> : null}
    </div>
  );
}
