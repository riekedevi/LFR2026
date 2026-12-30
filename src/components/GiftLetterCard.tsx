import React from 'react';
import { ExternalLink, Gift } from 'lucide-react';
import { GIFT_TYPE_LABELS } from '../lib/constants';
import { sanitizeExternalUrl } from '../lib/crypto';
import type { GiftType } from '../types';

interface GiftLetterCardProps {
  giftEnabled?: boolean;
  giftType?: GiftType;
  giftUrl?: string;
  giftMessage?: string;
  previewMode?: boolean;
}

export function GiftLetterCard({
  giftEnabled,
  giftType = 'none',
  giftUrl = '',
  giftMessage = '',
  previewMode = false,
}: GiftLetterCardProps) {
  const [opened, setOpened] = React.useState(false);

  const safeUrl = sanitizeExternalUrl(giftUrl);
  // Render NOTHING if gift is disabled or URL is missing/invalid
  if (!giftEnabled || !safeUrl || !safeUrl.startsWith('https://')) {
    return null;
  }

  const label = GIFT_TYPE_LABELS[giftType] || 'Gift Link';

  return (
    <section
      aria-label="Gift Letter"
      className="w-full max-w-[740px] mx-auto mt-10 px-1"
    >
      {!opened ? (
        <button
          type="button"
          onClick={() => setOpened(true)}
          className="group w-full text-left bg-[#FCE4EC] hover:bg-[#FADAE4] border border-[#EAB8C7] hover:border-[#C95B7E] rounded-[2px] px-7 py-7 sm:px-10 sm:py-8 transition-all duration-300 shadow-[0_14px_34px_-24px_rgba(201,91,126,0.45)] flex items-center justify-between gap-5"
        >
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <span className="w-12 h-12 rounded-full bg-[#FFF7F9] border border-[#EAB8C7] text-[#C95B7E] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
              <Gift className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="font-serif text-2xl sm:text-[26px] text-[#4A2230] leading-snug">
                Haloo, ada sedikit gift letter
              </p>
              <p className="text-xs sm:text-sm text-[#7E4A5B] mt-0.5">
                Bisa di klik yaa!
              </p>
            </div>
          </div>

          <span className="hidden sm:inline-flex text-xs font-medium uppercase tracking-[0.14em] text-[#C95B7E] border-b border-[#C95B7E]/60 pb-0.5 whitespace-nowrap shrink-0">
            Buka
          </span>
        </button>
      ) : (
        <div className="animate-soft-pop bg-[#FFF7F9] border border-[#EAB8C7] rounded-[2px] px-7 py-8 sm:px-12 sm:py-10 text-center shadow-[0_18px_42px_-26px_rgba(201,91,126,0.35)]">
          <div className="w-11 h-11 rounded-full bg-[#FCE4EC] text-[#C95B7E] flex items-center justify-center mx-auto mb-4">
            <Gift className="w-5 h-5" />
          </div>

          <p className="text-[11px] uppercase tracking-[0.2em] text-[#9E6678] mb-2">
            {label}
          </p>

          <h3 className="font-serif text-2xl sm:text-3xl text-[#4A2230] mb-3">
            Sedikit gift untuk kamu
          </h3>

          <p className="text-sm sm:text-[15px] leading-relaxed text-[#6E3A4B] max-w-md mx-auto mb-7">
            {giftMessage.trim() || 'Semoga sedikit ini bisa bikin harimu makin manis ya!'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-7 py-3 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors inline-flex items-center gap-2 shadow-[0_10px_22px_-12px_rgba(201,91,126,0.7)]"
            >
              Buka {label}
              <ExternalLink className="w-4 h-4" />
            </a>
            {previewMode ? (
              <button
                type="button"
                onClick={() => setOpened(false)}
                className="px-4 py-3 text-xs text-[#9E6678] hover:text-[#4A2230]"
              >
                Tutup preview
              </button>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
