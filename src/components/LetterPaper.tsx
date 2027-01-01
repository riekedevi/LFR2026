import React from 'react';
import {
  FAREWELL_LINE,
  SIGNATURE_CLOSING,
  SIGNATURE_NAME,
  SIGNATURE_POSTSCRIPT,
  formatEditorialDate,
} from '../lib/constants';
import { renderRichTextToReact } from '../lib/richText';
import { LetterEnvelopeLogo } from './LetterSealLogo';
import type { LetterRecord } from '../types';

interface LetterPaperProps {
  letter: Pick<
    LetterRecord,
    | 'recipientName'
    | 'senderName'
    | 'letterTitle'
    | 'greeting'
    | 'letterContent'
    | 'closingMessage'
    | 'publishedAt'
    | 'createdAt'
  >;
  previewMode?: boolean;
}

export function LetterPaper({ letter, previewMode = false }: LetterPaperProps) {
  const dateLabel = formatEditorialDate(letter.publishedAt ?? letter.createdAt ?? new Date());
  const contentNodes = React.useMemo(
    () => renderRichTextToReact(letter.letterContent),
    [letter.letterContent]
  );

  return (
    <article
      className={`paper-surface relative w-full max-w-[740px] mx-auto border border-[#FFADC9] rounded-[2px] px-7 pt-14 pb-10 sm:px-14 sm:pt-[4.75rem] sm:pb-16 mt-9 shadow-[0_24px_60px_-32px_rgba(245,27,110,0.2)] ${
        previewMode ? '' : 'animate-fade-rise'
      }`}
    >
      {/* Pink Fanta Envelope Logo straddling the top edge of the stationery */}
      <div className="absolute -top-[26px] sm:-top-[30px] left-1/2 -translate-x-1/2">
        <LetterEnvelopeLogo size="md" />
      </div>

      {/* Letter Header Metadata */}
      <header className="mb-10 pb-8 border-b border-[#FFADC9]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#AD3865] mb-6">
          <span className="inline-flex items-center gap-2">
            <LetterEnvelopeLogo size="xs" className="!w-7 !h-[18px] !shadow-sm" />
            <span>
              From {letter.senderName || 'Rieke Devi'}
              <span className="mx-2" aria-hidden="true">·</span>
              To {letter.recipientName || 'You'}
            </span>
          </span>
          <span className="tabular-nums">{dateLabel}</span>
        </div>

        {letter.letterTitle ? (
          <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.2] text-[#4A0D25] [text-wrap:balance]">
            {letter.letterTitle}
          </h2>
        ) : (
          <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-[1.2] text-[#4A0D25]">
            Starting 2027 with a few honest words.
          </h2>
        )}
      </header>

      {/* Personalized Greeting */}
      <div className="font-serif italic text-xl sm:text-2xl text-[#4A0D25] mb-7">
        {letter.greeting?.trim() || `Dear ${letter.recipientName || 'Friend'},`}
      </div>

      {/* Letter Body Prose */}
      <div className="text-[15.5px] sm:text-[16.5px] leading-[1.9] text-[#520F2A] max-w-[65ch]">
        {contentNodes.length > 0 ? (
          contentNodes
        ) : (
          <p className="italic text-[#AD3865]">No letter content written yet.</p>
        )}
      </div>

      {/* Optional Closing Message */}
      {letter.closingMessage?.trim() ? (
        <div className="mt-8 pt-6 border-t border-[#FFADC9]/70 text-[15.5px] sm:text-[16px] leading-[1.85] text-[#751A3E] max-w-[62ch]">
          {letter.closingMessage}
        </div>
      ) : null}

      {/* Exact Immutable Closing Signature */}
      <footer className="mt-14 pt-8 border-t border-[#FFADC9] flex items-end justify-between gap-6">
        <div>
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
        </div>

        <LetterEnvelopeLogo size="sm" className="opacity-95 mb-1" />
      </footer>
    </article>
  );
}
