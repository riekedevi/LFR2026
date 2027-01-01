import React from 'react';
import { ArrowRight } from 'lucide-react';
import { EnvelopeHero } from '../components/EnvelopeHero';
import type { SiteSettings } from '../types';

interface LandingPageProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function LandingPage({ settings, onNavigate }: LandingPageProps) {
  const [showInfo, setShowInfo] = React.useState(false);
  const [tokenInput, setTokenInput] = React.useState('');
  const infoRef = React.useRef<HTMLDivElement>(null);

  const handleOpen = () => {
    setShowInfo(true);
    window.setTimeout(() => {
      infoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const handleGoToLetter = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = tokenInput.trim();
    if (!raw) return;
    // Allow pasting full URL or raw token
    const match = raw.match(/\/letter\/([a-zA-Z0-9_-]+)/);
    const token = match ? match[1] : raw;
    onNavigate(`/letter/${encodeURIComponent(token)}`);
  };

  return (
    <main>
      <EnvelopeHero
        title={settings.websiteTitle}
        subtitle={settings.websiteSubtitle}
        senderName={settings.defaultSenderName}
        recipientName="You"
        buttonLabel="Open Your Letter"
        onOpen={handleOpen}
        secondaryNote={
          <button
            type="button"
            onClick={() => onNavigate('/words')}
            className="hover:text-[#4A0D25] border-b border-transparent hover:border-[#F51B6E] pb-0.5 transition-colors"
          >
            Read Words Left Behind
          </button>
        }
      />

      {showInfo ? (
        <section
          ref={infoRef}
          className="max-w-xl mx-auto px-5 pb-20 animate-fade-rise"
        >
          <div className="paper-surface border border-[#FFADC9] rounded-[2px] px-7 py-10 sm:px-12 text-center shadow-[0_18px_45px_-28px_rgba(245,27,110,0.22)]">
            <h2 className="font-serif text-3xl text-[#4A0D25] mb-3">
              Every letter has its own link
            </h2>
            <p className="text-sm leading-relaxed text-[#872249] mb-7">
              This is a private collection of personal letters for a new beginning from {settings.defaultSenderName}.
              Open the personal link Rieke sent you, or paste it below.
            </p>

            <form
              onSubmit={handleGoToLetter}
              className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto"
            >
              <input
                type="text"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste your letter link or code"
                className="flex-1 min-w-0 px-4 py-2.5 text-sm bg-[#FFFFFF] border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Open
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-[#FFADC9] flex flex-wrap items-center justify-center gap-6 text-xs text-[#AD3865]">
              <button
                type="button"
                onClick={() => onNavigate('/words')}
                className="hover:text-[#4A0D25] transition-colors"
              >
                Words Left Behind
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="hover:text-[#4A0D25] transition-colors"
              >
                Are you Rieke? Sign in
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#FFADC9] py-10 px-5 text-center">
        <p className="font-serif italic text-base text-[#872249]">
          {settings.projectName}
        </p>
        <p className="text-xs text-[#AD3865] mt-2">
          A personal letter for a new beginning by {settings.defaultSenderName}.
        </p>
      </footer>
    </main>
  );
}
