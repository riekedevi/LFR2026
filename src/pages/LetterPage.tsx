import React from 'react';
import { Download, FileText, Flower2, Loader2, Mic } from 'lucide-react';
import { EnvelopeHero } from '../components/EnvelopeHero';
import { FeedbackSection } from '../components/FeedbackSection';
import { FlowerOpeningAnimation } from '../components/FlowerOpeningAnimation';
import { GiftLetterCard } from '../components/GiftLetterCard';
import { LetterDownloadModal } from '../components/LetterDownloadModal';
import { LetterPaper } from '../components/LetterPaper';
import { MusicPlayer } from '../components/MusicPlayer';
import { VoiceNoteCard } from '../components/VoiceNoteCard';
import {
  fetchLetterByToken,
  incrementLetterAccessCount,
  listActiveMusicTracksByIds,
} from '../lib/data';
import { resolveFlowerDesignId } from '../lib/flowers';
import { formatAudioTime } from '../lib/voiceNote';
import type { LetterRecord, MusicTrackRecord, SiteSettings } from '../types';

interface LetterPageProps {
  token: string;
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function LetterPage({ token, settings, onNavigate }: LetterPageProps) {
  const [status, setStatus] = React.useState<'loading' | 'found' | 'unavailable' | 'error'>(
    'loading'
  );
  const [letter, setLetter] = React.useState<LetterRecord | null>(null);
  const [tracks, setTracks] = React.useState<MusicTrackRecord[]>([]);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [envelopeOpened, setEnvelopeOpened] = React.useState(false);
  const [showFlowerAnim, setShowFlowerAnim] = React.useState(false);
  const [letterMode, setLetterMode] = React.useState<'written' | 'voicenote'>('written');
  const [downloadOpen, setDownloadOpen] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    setStatus('loading');
    setEnvelopeOpened(false);
    setShowFlowerAnim(false);
    setTracks([]);

    (async () => {
      const result = await fetchLetterByToken(token);
      if (!active) return;
      if (result.state === 'unavailable') {
        setStatus('unavailable');
        return;
      }
      if (result.state === 'error') {
        setErrorMsg(result.message);
        setStatus('error');
        return;
      }
      const hasVn = Boolean(
        result.letter.voiceNoteId ||
          (result.letter.voiceNoteUrl && result.letter.voiceNoteUrl.startsWith('https://'))
      );
      const hasText = Boolean(result.letter.letterContent && result.letter.letterContent.replace(/<[^>]*>/g, '').trim());
      setLetterMode(hasVn && !hasText ? 'voicenote' : 'written');
      setLetter(result.letter);
      setStatus('found');

      if (result.letter.musicEnabled && result.letter.musicTrackIds.length > 0) {
        const loadedTracks = await listActiveMusicTracksByIds(result.letter.musicTrackIds);
        if (active) setTracks(loadedTracks);
      }
    })();

    return () => {
      active = false;
    };
  }, [token]);

  const handleOpenEnvelope = () => {
    setEnvelopeOpened(true);
    const activeFlower = resolveFlowerDesignId(letter?.flowerDesign);
    if (activeFlower !== 'none') {
      setShowFlowerAnim(true);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (letter) {
      void incrementLetterAccessCount(letter);
    }
  };

  if (status === 'loading') {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-5 py-20 text-center">
        <Loader2 className="w-6 h-6 text-[#F51B6E] animate-spin mb-4" />
        <p className="font-serif italic text-lg text-[#872249]">
          Preparing your letter...
        </p>
      </main>
    );
  }

  if (status === 'unavailable') {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-20">
        <div className="max-w-md w-full paper-surface border border-[#FFADC9] rounded-[2px] px-8 py-14 text-center shadow-[0_20px_48px_-30px_rgba(245,27,110,0.2)]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#AD3865] mb-5">
            {settings.projectName}
          </p>
          <h1 className="font-serif text-3xl text-[#4A0D25] mb-3 [text-wrap:balance]">
            This letter is no longer available.
          </h1>
          <p className="font-serif italic text-lg text-[#872249] mb-9">
            Thank you for being part of this little story.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-6 py-2.5 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors"
            >
              Return Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/words')}
              className="px-5 py-2.5 text-sm text-[#872249] hover:text-[#4A0D25] transition-colors"
            >
              Words Left Behind
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (status === 'error' || !letter) {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-20">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] px-8 py-12 text-center">
          <h1 className="font-serif text-2xl text-[#4A0D25] mb-3">
            Could not open this letter
          </h1>
          <p className="text-sm text-[#872249] mb-7">{errorMsg}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  if (!envelopeOpened) {
    return (
      <main>
        <EnvelopeHero
          title={settings.websiteTitle}
          subtitle={settings.websiteSubtitle}
          senderName={letter.senderName}
          recipientName={letter.recipientName}
          buttonLabel="Open Your Letter"
          onOpen={handleOpenEnvelope}
        />
      </main>
    );
  }

  const hasVoiceNote = Boolean(
    letter.voiceNoteId || (letter.voiceNoteUrl && letter.voiceNoteUrl.startsWith('https://'))
  );

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FFE8F1] px-4 sm:px-6 pt-10 sm:pt-14">
      {letter.musicEnabled && tracks.length > 0 ? <MusicPlayer tracks={tracks} /> : null}

      {hasVoiceNote ? (
        <div className="w-full max-w-[740px] mx-auto mb-7 space-y-3 text-center">
          <div
            role="tablist"
            aria-label="Choose letter format"
            className="inline-flex items-center gap-1 p-1 bg-[#FFC4DC] border border-[#FF8FB8] rounded-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={letterMode === 'written'}
              onClick={() => setLetterMode('written')}
              className={`px-4 sm:px-5 py-2 text-xs sm:text-sm font-medium rounded-[2px] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                letterMode === 'written'
                  ? 'bg-[#FFFFFF] text-[#4A0D25] shadow-sm'
                  : 'text-[#872249] hover:text-[#4A0D25]'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-[#F51B6E]" />
              Versi Ketikan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={letterMode === 'voicenote'}
              onClick={() => setLetterMode('voicenote')}
              className={`px-4 sm:px-5 py-2 text-xs sm:text-sm font-medium rounded-[2px] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                letterMode === 'voicenote'
                  ? 'bg-[#F51B6E] text-white shadow-sm'
                  : 'text-[#872249] hover:text-[#4A0D25]'
              }`}
            >
              <Mic className={`w-3.5 h-3.5 ${letterMode === 'voicenote' ? 'text-white' : 'text-[#F51B6E]'}`} />
              Versi Voicenote
            </button>
          </div>
          {letterMode === 'written' ? (
            <button
              type="button"
              onClick={() => setLetterMode('voicenote')}
              className="w-full max-w-md mx-auto flex items-center justify-between gap-3 px-4 py-3 bg-[#FFD4E5]/85 hover:bg-[#FFC4DC] border border-[#FF70A6] rounded-[2px] text-left transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#F51B6E] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Mic className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-[#4A0D25] truncate">
                    Dengarkan Voicenote dari Rieke
                  </p>
                  <p className="text-[11px] text-[#872249] tabular-nums">
                    {letter.voiceNoteDurationSec && letter.voiceNoteDurationSec > 0
                      ? `Durasi ${formatAudioTime(letter.voiceNoteDurationSec)} · Klik untuk memutar`
                      : 'Klik di sini untuk versi suara'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-[#F51B6E] shrink-0">Putar</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {hasVoiceNote && letterMode === 'voicenote' ? (
        <VoiceNoteCard letter={letter} />
      ) : (
        <LetterPaper letter={letter} />
      )}

      {/* Save / Download Letter as 9:16 Image (2K / 4K, PNG / JPG) */}
      <div className="w-full max-w-[740px] mx-auto mt-6 flex justify-center">
        <button
          type="button"
          onClick={() => setDownloadOpen(true)}
          className="px-5 py-2.5 text-xs sm:text-sm font-medium bg-[#FFFFFF] border border-[#FF70A6] text-[#4A0D25] hover:border-[#F51B6E] hover:bg-[#FFD4E5]/60 rounded-sm inline-flex items-center gap-2 transition-colors shadow-[0_8px_24px_-16px_rgba(245,27,110,0.4)]"
        >
          <Download className="w-4 h-4 text-[#F51B6E]" />
          Download Surat (9:16 PNG/JPG · 2K/4K)
        </button>
      </div>

      <GiftLetterCard
        giftEnabled={letter.giftEnabled}
        giftType={letter.giftType}
        giftUrl={letter.giftUrl}
        giftMessage={letter.giftMessage}
      />

      <FeedbackSection
        letterId={letter.letterId}
        recipientName={letter.recipientName}
        letterTitle={letter.letterTitle}
        onViewWordsLeftBehind={() => onNavigate('/words')}
      />

      {downloadOpen ? (
        <LetterDownloadModal
          letter={letter}
          brandName={settings.projectName}
          onClose={() => setDownloadOpen(false)}
        />
      ) : null}

      {showFlowerAnim && resolveFlowerDesignId(letter.flowerDesign) !== 'none' ? (
        <FlowerOpeningAnimation
          design={resolveFlowerDesignId(letter.flowerDesign)}
          recipientName={letter.recipientName}
          onComplete={() => setShowFlowerAnim(false)}
          durationMs={3400}
        />
      ) : null}

      <footer className="border-t border-[#FFADC9] py-8 px-5 text-center">
        <button
          type="button"
          onClick={() => setEnvelopeOpened(false)}
          className="text-xs text-[#AD3865] hover:text-[#4A0D25] transition-colors"
        >
          Refold envelope
        </button>
        {resolveFlowerDesignId(letter.flowerDesign) !== 'none' ? (
          <>
            <span className="mx-3 text-[#FF70A6]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShowFlowerAnim(true)}
              className="text-xs text-[#AD3865] hover:text-[#4A0D25] transition-colors inline-flex items-center gap-1"
            >
              <Flower2 className="w-3.5 h-3.5 text-[#F51B6E]" />
              Lihat bunga lagi
            </button>
          </>
        ) : null}
        <span className="mx-3 text-[#FF70A6]" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onNavigate('/words')}
          className="text-xs text-[#AD3865] hover:text-[#4A0D25] transition-colors"
        >
          Words Left Behind
        </button>
      </footer>
    </main>
  );
}
