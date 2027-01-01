import React from 'react';
import { ASSETS } from '../lib/constants';

interface EnvelopeHeroProps {
  title: string;
  subtitle: string;
  senderName: string;
  recipientName: string;
  buttonLabel?: string;
  onOpen: () => void;
  secondaryNote?: React.ReactNode;
}

export function EnvelopeHero({
  title,
  subtitle,
  senderName,
  recipientName,
  buttonLabel = 'Open Your Letter',
  onOpen,
  secondaryNote,
}: EnvelopeHeroProps) {
  const [opening, setOpening] = React.useState(false);

  const handleTrigger = () => {
    if (opening) return;
    setOpening(true);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      onOpen();
    }, reduced ? 80 : 1200);
  };

  return (
    <section className="relative min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-5 py-14 sm:py-20 overflow-hidden">
      {/* Subtle stationery desk photographic backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={ASSETS.backdrop}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-[0.18] saturate-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#FFD4E5]/85 via-[#FFE8F1]/80 to-[#FFE8F1]" />
      </div>

      <div className="relative z-10 w-full max-w-2xl mx-auto text-center">
        <p className="text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#AD3865] mb-4">
          Hello 2027, From Rieke
        </p>

        <h1 className="font-serif text-[clamp(2.25rem,5vw,3.85rem)] font-medium leading-[1.08] tracking-[-0.01em] text-[#4A0D25] mb-4 [text-wrap:balance]">
          {title}
        </h1>

        <p className="font-serif italic text-lg sm:text-xl text-[#872249] mb-12 sm:mb-14">
          {subtitle}
        </p>

        {/* Tactile 3D Sealed Envelope */}
        <div className="envelope-perspective mx-auto w-full max-w-[440px] sm:max-w-[490px] mb-10 sm:mb-12">
          <div
            role="button"
            tabIndex={0}
            aria-label={`Open letter from ${senderName} to ${recipientName}`}
            onClick={handleTrigger}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTrigger();
              }
            }}
            className="group relative aspect-[16/10] w-full rounded-[2px] cursor-pointer select-none shadow-[0_24px_55px_-22px_rgba(245,27,110,0.22),0_4px_12px_rgba(245,27,110,0.06)] transition-transform duration-500 ease-out hover:-translate-y-1"
          >
            {/* Envelope interior back */}
            <div className="absolute inset-0 bg-[#D81661] rounded-[2px] overflow-hidden border border-[#C41257]">
              <div className="absolute inset-0 bg-gradient-to-b from-[#C41257] to-[#FF3888]" />
            </div>

            {/* Inner paper letter preview sliding upward when opened */}
            <div
              className={`envelope-letter-sheet absolute left-[6%] right-[6%] top-[10%] bottom-[8%] bg-[#FFFFFF] border border-[#FFA6C5] shadow-sm px-6 py-5 flex flex-col items-center justify-between text-center rounded-[1px] ${
                opening ? 'envelope-letter-sheet-open z-20' : 'opacity-90 z-10'
              }`}
            >
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#F51B6E]">
                A Personal Letter
              </span>
              <p className="font-serif italic text-lg sm:text-xl text-[#4A0D25]">
                Dear {recipientName},
              </p>
              <div className="w-16 h-px bg-[#FF8FB8]" />
            </div>

            {/* Bottom & side envelope pocket flaps */}
            <svg
              viewBox="0 0 400 250"
              className="absolute inset-0 w-full h-full z-20 pointer-events-none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* Left triangle */}
              <polygon points="0,0 200,145 0,250" fill="#FF4D94" stroke="#E61E6C" strokeWidth="1" />
              {/* Right triangle */}
              <polygon points="400,0 200,145 400,250" fill="#FF3888" stroke="#E61E6C" strokeWidth="1" />
              {/* Bottom triangle */}
              <polygon points="0,250 200,126 400,250" fill="#FF619F" stroke="#E61E6C" strokeWidth="1" />
            </svg>

            {/* Sender & Recipient inscription on front of envelope */}
            <div
              className={`absolute inset-x-6 bottom-5 sm:bottom-6 z-20 text-left transition-opacity duration-300 pointer-events-none ${
                opening ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-white/90 drop-shadow-sm">
                    From
                  </p>
                  <p className="font-serif text-sm sm:text-base font-medium text-white truncate drop-shadow-sm">
                    {senderName}
                  </p>
                </div>
                <div className="min-w-0 text-right">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-white/90 drop-shadow-sm">
                    To
                  </p>
                  <p className="font-serif italic text-base sm:text-lg font-medium text-white truncate max-w-[180px] sm:max-w-[220px] drop-shadow-sm">
                    {recipientName}
                  </p>
                </div>
              </div>
            </div>

            {/* Top triangular flap */}
            <div
              className={`envelope-flap absolute inset-x-0 top-0 h-[58%] pointer-events-none ${
                opening ? 'envelope-flap-open z-10' : 'z-30'
              }`}
            >
              <svg
                viewBox="0 0 400 145"
                className="w-full h-full drop-shadow-[0_3px_8px_rgba(196,18,87,0.22)]"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polygon
                  points="0,0 400,0 200,142"
                  fill="#FF75AC"
                  stroke="#D91662"
                  strokeWidth="1"
                />
              </svg>
            </div>

            {/* Wax Seal Image */}
            <div
              className={`envelope-seal-wrap absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 z-40 w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full overflow-hidden shadow-[0_8px_20px_-6px_rgba(196,18,87,0.45)] border-2 border-white/75 bg-[#F51B6E] pointer-events-none ${
                opening ? 'envelope-seal-broken' : 'group-hover:scale-105'
              }`}
            >
              <img
                src={ASSETS.waxSeal}
                alt="Pink Fanta wax seal"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.52]"
              />
              <span className="absolute inset-0 flex items-center justify-center font-serif italic text-white/95 text-base tracking-wide drop-shadow-sm">
                R
              </span>
            </div>
          </div>
        </div>

        {/* Open CTA */}
        <button
          type="button"
          onClick={handleTrigger}
          disabled={opening}
          className="px-9 py-3.5 text-sm font-medium tracking-[0.06em] bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] active:scale-[0.99] transition-all disabled:opacity-75 shadow-[0_10px_24px_-12px_rgba(245,27,110,0.65)]"
        >
          {opening ? 'Opening...' : buttonLabel}
        </button>

        {secondaryNote ? (
          <div className="mt-8 text-xs text-[#AD3865]">{secondaryNote}</div>
        ) : null}
      </div>
    </section>
  );
}
