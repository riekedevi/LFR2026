import React from 'react';
import { FileText, Loader2, Mic } from 'lucide-react';
import { EnvelopeHero } from '../components/EnvelopeHero';
import { FeedbackSection } from '../components/FeedbackSection';
import { GiftLetterCard } from '../components/GiftLetterCard';
import { LetterPaper } from '../components/LetterPaper';
import { MusicPlayer } from '../components/MusicPlayer';
import { VoiceNoteCard } from '../components/VoiceNoteCard';
import {
  fetchLetterByToken,
  incrementLetterAccessCount,
  listActiveMusicTracksByIds,
} from '../lib/data';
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
  const [letterMode, setLetterMode] = React.useState<'written' | 'voicenote'>('written');

  React.useEffect(() => {
    let active = true;
    setStatus('loading');
    setEnvelopeOpened(false);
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (letter) {
      void incrementLetterAccessCount(letter);
    }
  };

  if (status === 'loading') {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-5 py-20 text-center">
        <Loader2 className="w-6 h-6 text-[#C95B7E] animate-spin mb-4" />
        <p className="font-serif italic text-lg text-[#7E4A5B]">
          Preparing your letter...
        </p>
      </main>
    );
  }

  if (status === 'unavailable') {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-20">
        <div className="max-w-md w-full paper-surface border border-[#F2C9D6] rounded-[2px] px-8 py-14 text-center shadow-[0_20px_48px_-30px_rgba(130,52,78,0.2)]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#9E6678] mb-5">
            {settings.projectName}
          </p>
          <h1 className="font-serif text-3xl text-[#4A2230] mb-3 [text-wrap:balance]">
            This letter is no longer available.
          </h1>
          <p className="font-serif italic text-lg text-[#7E4A5B] mb-9">
            Thank you for being part of this little story.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-6 py-2.5 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors"
            >
              Return Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/words')}
              className="px-5 py-2.5 text-sm text-[#7E4A5B] hover:text-[#4A2230] transition-colors"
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
        <div className="max-w-md w-full bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] px-8 py-12 text-center">
          <h1 className="font-serif text-2xl text-[#4A2230] mb-3">
            Could not open this letter
          </h1>
          <p className="text-sm text-[#7E4A5B] mb-7">{errorMsg}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors"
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

  const hasVoiceNote = Boolean(letter.voiceNoteUrl && letter.voiceNoteUrl.startsWith('https://'));

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FDF2F4] px-4 sm:px-6 pt-10 sm:pt-14">
      {letter.musicEnabled && tracks.length > 0 ? <MusicPlayer tracks={tracks} /> : null}

      {hasVoiceNote ? (
        <div className="w-full max-w-[740px] mx-auto mb-7 flex justify-center">
          <div
            role="tablist"
            aria-label="Choose letter format"
            className="inline-flex items-center gap-1 p-1 bg-[#F9DCE5] border border-[#EAB8C7] rounded-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={letterMode === 'written'}
              onClick={() => setLetterMode('written')}
              className={`px-4 sm:px-5 py-2 text-xs sm:text-sm font-medium rounded-[2px] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                letterMode === 'written'
                  ? 'bg-[#FFF7F9] text-[#4A2230] shadow-sm'
                  : 'text-[#7E4A5B] hover:text-[#4A2230]'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-[#C95B7E]" />
              Versi Ketikan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={letterMode === 'voicenote'}
              onClick={() => setLetterMode('voicenote')}
              className={`px-4 sm:px-5 py-2 text-xs sm:text-sm font-medium rounded-[2px] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                letterMode === 'voicenote'
                  ? 'bg-[#FFF7F9] text-[#4A2230] shadow-sm'
                  : 'text-[#7E4A5B] hover:text-[#4A2230]'
              }`}
            >
              <Mic className="w-3.5 h-3.5 text-[#C95B7E]" />
              Versi Voicenote
            </button>
          </div>
        </div>
      ) : null}

      {hasVoiceNote && letterMode === 'voicenote' ? (
        <VoiceNoteCard letter={letter} />
      ) : (
        <LetterPaper letter={letter} />
      )}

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

      <footer className="border-t border-[#F2C9D6] py-8 px-5 text-center">
        <button
          type="button"
          onClick={() => setEnvelopeOpened(false)}
          className="text-xs text-[#9E6678] hover:text-[#4A2230] transition-colors"
        >
          Refold envelope
        </button>
        <span className="mx-3 text-[#E0A0B4]" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onNavigate('/words')}
          className="text-xs text-[#9E6678] hover:text-[#4A2230] transition-colors"
        >
          Words Left Behind
        </button>
      </footer>
    </main>
  );
}
