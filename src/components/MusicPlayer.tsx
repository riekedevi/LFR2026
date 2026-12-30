import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASSETS } from '../lib/constants';
import { sanitizeExternalUrl } from '../lib/crypto';
import type { MusicTrackRecord } from '../types';

interface MusicPlayerProps {
  tracks: MusicTrackRecord[];
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MusicPlayer({ tracks }: MusicPlayerProps) {
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [volume, setVolume] = React.useState(0.8);
  const [muted, setMuted] = React.useState(false);
  const [showList, setShowList] = React.useState(false);
  const [coverFailed, setCoverFailed] = React.useState(false);

  const activeTrack = tracks[currentIndex] ?? null;

  React.useEffect(() => {
    setCoverFailed(false);
    setErrorMsg('');
    setCurrentTime(0);
    setDuration(activeTrack?.durationSec || 0);
  }, [activeTrack?.musicId, activeTrack?.durationSec]);

  React.useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = muted ? 0 : volume;
  }, [volume, muted]);

  if (!activeTrack) return null;

  const safeAudioUrl = sanitizeExternalUrl(activeTrack.audioUrl);
  const safeCoverUrl =
    !coverFailed && activeTrack.coverUrl
      ? sanitizeExternalUrl(activeTrack.coverUrl) || ASSETS.musicCoverDefault
      : ASSETS.musicCoverDefault;

  const handleTogglePlay = async () => {
    const el = audioRef.current;
    if (!el || !safeAudioUrl) {
      setErrorMsg('This track cannot be played right now.');
      return;
    }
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
      setErrorMsg('Playback could not start. Tap play again to retry.');
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectTrack = (idx: number) => {
    if (idx === currentIndex) {
      void handleTogglePlay();
      return;
    }
    const wasPlaying = isPlaying;
    setCurrentIndex(idx);
    setIsPlaying(false);
    setErrorMsg('');
    if (wasPlaying) {
      // Wait for new src to mount then start only after explicit previous user intent
      window.setTimeout(() => {
        const el = audioRef.current;
        if (!el) return;
        setIsLoading(true);
        el.play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false))
          .finally(() => setIsLoading(false));
      }, 60);
    }
  };

  const handlePrev = () => {
    if (tracks.length < 2) return;
    handleSelectTrack((currentIndex - 1 + tracks.length) % tracks.length);
  };

  const handleNext = () => {
    if (tracks.length < 2) return;
    handleSelectTrack((currentIndex + 1) % tracks.length);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  };

  const maxDuration = duration > 0 ? duration : activeTrack.durationSec || 100;

  return (
    <section
      aria-label="A Little Soundtrack for You"
      className="w-full max-w-[740px] mx-auto mb-8"
    >
      {/* Hidden audio element — NEVER autoplays */}
      <audio
        ref={audioRef}
        src={safeAudioUrl}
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
          if (tracks.length > 1) {
            handleNext();
          } else {
            setIsPlaying(false);
            setCurrentTime(0);
          }
        }}
        onError={() => {
          setIsLoading(false);
          setIsPlaying(false);
          setErrorMsg('Audio file could not be loaded.');
        }}
      />

      <div className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4 pb-3 border-b border-[#FFADC9]/70">
          <div>
            <h3 className="font-serif text-xl sm:text-2xl text-[#4A0D25]">
              A Little Soundtrack for You
            </h3>
            <p className="text-xs text-[#AD3865] mt-0.5">
              Choose a song to accompany your letter.
            </p>
          </div>
          {tracks.length > 1 ? (
            <button
              type="button"
              onClick={() => setShowList((v) => !v)}
              className="flex items-center gap-1 text-xs text-[#872249] hover:text-[#4A0D25] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{tracks.length} tracks</span>
              {showList ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-4 sm:gap-5">
          {/* Album Artwork */}
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[2px] overflow-hidden shrink-0 border border-[#FFADC9] bg-[#FFD4E5]">
            <img
              src={safeCoverUrl}
              alt={`Cover artwork for ${activeTrack.title}`}
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Info + Progress */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-serif text-lg font-medium text-[#4A0D25] truncate leading-tight">
                  {activeTrack.title}
                </p>
                <p className="text-xs text-[#AD3865] truncate mt-0.5">
                  {activeTrack.artist}
                </p>
              </div>

              {/* Playback controls */}
              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                {tracks.length > 1 ? (
                  <button
                    type="button"
                    aria-label="Previous track"
                    onClick={handlePrev}
                    className="p-2 text-[#872249] hover:text-[#4A0D25] transition-colors"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                ) : null}

                <button
                  type="button"
                  aria-label={isPlaying ? 'Pause music' : 'Play music'}
                  onClick={handleTogglePlay}
                  className="w-10 h-10 rounded-full bg-[#F51B6E] text-white flex items-center justify-center hover:bg-[#D1125C] transition-colors shrink-0"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5" />
                  )}
                </button>

                {tracks.length > 1 ? (
                  <button
                    type="button"
                    aria-label="Next track"
                    onClick={handleNext}
                    className="p-2 text-[#872249] hover:text-[#4A0D25] transition-colors"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Seekbar & volume */}
            <div className="mt-3 flex items-center gap-3">
              <span className="text-[11px] text-[#AD3865] tabular-nums w-9 shrink-0">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                aria-label="Seek playback position"
                min={0}
                max={maxDuration}
                step={0.5}
                value={Math.min(currentTime, maxDuration)}
                onChange={handleSeek}
                className="stationery-range flex-1 min-w-0"
              />
              <span className="text-[11px] text-[#AD3865] tabular-nums w-9 text-right shrink-0">
                {formatTime(duration || activeTrack.durationSec)}
              </span>

              <div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-[#FFADC9]">
                <button
                  type="button"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  onClick={() => setMuted((m) => !m)}
                  className="p-1 text-[#872249] hover:text-[#4A0D25] transition-colors"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="Volume control"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    setVolume(Number(e.target.value));
                    if (muted) setMuted(false);
                  }}
                  className="stationery-range w-16"
                />
              </div>
            </div>
          </div>
        </div>

        {errorMsg ? (
          <p className="mt-3 text-xs text-[#C40E4D]">{errorMsg}</p>
        ) : null}

        {/* Track selector dropdown */}
        {tracks.length > 1 && showList ? (
          <div className="mt-4 pt-3 border-t border-[#FFADC9] space-y-1">
            {tracks.map((track, idx) => {
              const selected = idx === currentIndex;
              return (
                <button
                  key={track.musicId}
                  type="button"
                  onClick={() => handleSelectTrack(idx)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-left rounded-[2px] transition-colors ${
                    selected
                      ? 'bg-[#FFD4E5] text-[#4A0D25]'
                      : 'text-[#872249] hover:bg-[#FFE8F1] hover:text-[#4A0D25]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {idx + 1}. {track.title}
                    </p>
                    <p className="text-xs text-[#AD3865] truncate">{track.artist}</p>
                  </div>
                  <span className="text-xs tabular-nums text-[#AD3865] shrink-0">
                    {selected && isPlaying ? 'Playing' : formatTime(track.durationSec)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
