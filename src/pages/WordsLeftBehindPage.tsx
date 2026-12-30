import React from 'react';
import { Loader2 } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { formatEditorialDate } from '../lib/constants';
import { fetchPublicFeedbackPage } from '../lib/data';
import { VoiceNoteInlinePlayer } from '../components/VoiceNoteInlinePlayer';
import type { PublicFeedbackRecord, SiteSettings } from '../types';

interface WordsLeftBehindPageProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function WordsLeftBehindPage({
  settings,
  onNavigate,
}: WordsLeftBehindPageProps) {
  const [items, setItems] = React.useState<PublicFeedbackRecord[]>([]);
  const [cursor, setCursor] = React.useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const page = await fetchPublicFeedbackPage(9, null);
        if (!active) return;
        setItems(page.items);
        setCursor(page.lastDoc);
        setHasMore(page.hasMore);
      } catch {
        if (!active) return;
        setErrorMsg('Unable to load shared notes right now.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLoadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchPublicFeedbackPage(9, cursor);
      setItems((prev) => [...prev, ...page.items]);
      setCursor(page.lastDoc);
      setHasMore(page.hasMore);
    } catch {
      setErrorMsg('Could not load more notes right now.');
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FFE8F1]">
      <section className="max-w-5xl mx-auto px-5 sm:px-8 pt-16 sm:pt-20 pb-24">
        <header className="max-w-2xl mx-auto text-center mb-14 sm:mb-16">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#AD3865] mb-4">
            {settings.projectName}
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4.5vw,3.5rem)] font-medium tracking-tight text-[#4A0D25] leading-[1.1] mb-3 [text-wrap:balance]">
            WORDS LEFT BEHIND
          </h1>
          <p className="font-serif italic text-lg sm:text-xl text-[#872249]">
            Little words, meaningful memories.
          </p>
          <div className="w-14 h-px bg-[#FF70A6] mx-auto mt-8" />
        </header>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-5 h-5 text-[#F51B6E] animate-spin mb-3" />
            <p className="text-sm text-[#AD3865]">Gathering notes...</p>
          </div>
        ) : errorMsg && items.length === 0 ? (
          <div className="max-w-md mx-auto bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] p-10 text-center">
            <p className="text-sm text-[#872249]">{errorMsg}</p>
          </div>
        ) : items.length === 0 ? (
          <div className="max-w-lg mx-auto paper-surface border border-[#FFADC9] rounded-[2px] px-8 py-14 text-center">
            <h2 className="font-serif text-2xl text-[#4A0D25] mb-3">
              The first pages are waiting
            </h2>
            <p className="text-sm leading-relaxed text-[#872249] mb-8">
              Approved public notes from friends and loved ones will appear here once shared.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-6 py-2.5 text-sm font-medium border border-[#FF70A6] text-[#4A0D25] rounded-sm hover:border-[#F51B6E] hover:text-[#F51B6E] transition-colors"
            >
              Back to Envelope
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item) => (
                <article
                  key={item.feedbackId}
                  className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] p-7 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <div className="space-y-4">
                    {item.message ? (
                      <p className="font-serif text-lg leading-[1.65] text-[#4A0D25] whitespace-pre-wrap break-words">
                        “{item.message}”
                      </p>
                    ) : null}
                    {item.voiceNoteId ? (
                      <VoiceNoteInlinePlayer
                        voiceNoteId={item.voiceNoteId}
                        mimeType={item.voiceNoteMimeType}
                        durationSec={item.voiceNoteDurationSec}
                        label={`Voice note · ${item.displayName || 'Anonymous'}`}
                      />
                    ) : null}
                  </div>
                  <footer className="mt-7 pt-4 border-t border-[#FFADC9]/80 flex items-baseline justify-between gap-3">
                    <span className="font-medium text-sm text-[#4A0D25] truncate">
                      {item.displayName || 'Anonymous'}
                    </span>
                    <span className="text-[11px] text-[#AD3865] tabular-nums shrink-0">
                      {formatEditorialDate(item.createdAt)}
                    </span>
                  </footer>
                </article>
              ))}
            </div>

            {errorMsg ? (
              <p className="mt-6 text-center text-xs text-[#C40E4D]">{errorMsg}</p>
            ) : null}

            {hasMore ? (
              <div className="mt-12 text-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="px-8 py-3 text-sm font-medium border border-[#FF70A6] text-[#4A0D25] rounded-sm hover:border-[#F51B6E] hover:text-[#F51B6E] transition-colors disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    'Load More'
                  )}
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}
