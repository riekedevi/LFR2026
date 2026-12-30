import React from 'react';
import { Check, Lock, Globe } from 'lucide-react';
import { LIMITS } from '../lib/constants';
import { submitRecipientFeedback } from '../lib/data';
import type { FeedbackVisibility } from '../types';

interface FeedbackSectionProps {
  letterId: string;
  recipientName: string;
  letterTitle: string;
  onViewWordsLeftBehind: () => void;
}

const COOLDOWN_MS = 20_000;

export function FeedbackSection({
  letterId,
  recipientName,
  letterTitle,
  onViewWordsLeftBehind,
}: FeedbackSectionProps) {
  const [name, setName] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [visibility, setVisibility] = React.useState<FeedbackVisibility>('private');
  const [honeypot, setHoneypot] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Silent anti-spam honeypot
    if (honeypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    const trimmedMsg = message.trim();
    if (trimmedMsg.length < LIMITS.feedbackMessageMin) {
      setErrorMsg('Please write a short message before sending.');
      return;
    }

    // Gentle client-side rate limit per browser session
    const lastKey = `dear2026_last_fb_${letterId}`;
    const lastTs = Number(typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(lastKey) : 0);
    if (lastTs && Date.now() - lastTs < COOLDOWN_MS) {
      setErrorMsg('Please wait a moment before sending another note.');
      return;
    }

    setSubmitting(true);
    try {
      await submitRecipientFeedback({
        letterId,
        recipientName,
        letterTitle,
        displayName: name.trim(),
        message: trimmedMsg,
        visibility,
      });
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(lastKey, String(Date.now()));
      }
      setSubmitted(true);
      setName('');
      setMessage('');
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('permission-denied') || msg.includes('Missing or insufficient')) {
        setErrorMsg('Feedback is currently unavailable for this letter.');
      } else {
        setErrorMsg('Could not send your feedback right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <section className="w-full max-w-[740px] mx-auto mt-14 pb-20 px-1">
        <div className="animate-soft-pop bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] px-7 py-12 sm:px-14 text-center">
          <div className="w-12 h-12 rounded-full bg-[#FFD4E5] text-[#F51B6E] flex items-center justify-center mx-auto mb-5">
            <Check className="w-5 h-5" />
          </div>
          <h3 className="font-serif text-3xl text-[#4A0D25] mb-3">
            Thank you for writing
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-[#872249] max-w-md mx-auto">
            Thank you for taking the time to write to me. Your words mean a lot.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {visibility === 'public' ? (
              <button
                type="button"
                onClick={onViewWordsLeftBehind}
                className="text-xs uppercase tracking-[0.16em] text-[#F51B6E] border-b border-[#F51B6E]/60 pb-0.5 hover:text-[#4A0D25] hover:border-[#4A0D25] transition-colors"
              >
                Visit Words Left Behind
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-xs uppercase tracking-[0.16em] text-[#AD3865] hover:text-[#4A0D25] transition-colors"
            >
              Send another note
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="before-you-go"
      className="w-full max-w-[740px] mx-auto mt-14 pb-20 px-1"
    >
      <div className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] px-7 py-10 sm:px-14 sm:py-12">
        <div className="mb-8 pb-6 border-b border-[#FFADC9]">
          <h3 className="font-serif text-3xl sm:text-4xl font-medium text-[#4A0D25]">
            Before You Go...
          </h3>
          <p className="font-serif italic text-lg text-[#872249] mt-1">
            I&apos;d love to hear something from you.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Hidden anti-spam honeypot field */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website_hp">Leave blank</label>
            <input
              id="website_hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="fb-name"
              className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-2"
            >
              Your Name <span className="normal-case tracking-normal text-[#AD3865]">(optional)</span>
            </label>
            <input
              id="fb-name"
              type="text"
              maxLength={LIMITS.feedbackNameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Leave blank to appear as Anonymous"
              className="w-full px-4 py-3 text-sm bg-[#FFE8F1]/60 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="fb-message"
              className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-2"
            >
              Your Message <span className="text-[#F51B6E]">*</span>
            </label>
            <textarea
              id="fb-message"
              rows={5}
              required
              maxLength={LIMITS.feedbackMessageMax}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a memory, a note, or a wish for 2027..."
              className="w-full px-4 py-3 text-sm leading-relaxed bg-[#FFE8F1]/60 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E] transition-colors resize-y"
            />
            <div className="mt-1.5 text-right text-[11px] text-[#AD3865] tabular-nums">
              {message.length} / {LIMITS.feedbackMessageMax}
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-xs uppercase tracking-[0.14em] text-[#872249] mb-3">
              Who can read this?
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`block cursor-pointer border rounded-[2px] p-4 transition-colors ${
                  visibility === 'public'
                    ? 'border-[#F51B6E] bg-[#FFD4E5]/70'
                    : 'border-[#FFADC9] bg-[#FFFFFF] hover:border-[#FF70A6]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="visibility"
                    value="public"
                    checked={visibility === 'public'}
                    onChange={() => setVisibility('public')}
                    className="mt-1 accent-[#F51B6E]"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#4A0D25] flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#F51B6E]" />
                      Public — Share my feedback
                    </p>
                    <p className="text-xs leading-relaxed text-[#872249] mt-1">
                      My feedback can be displayed on Rieke&apos;s public website.
                    </p>
                  </div>
                </div>
              </label>

              <label
                className={`block cursor-pointer border rounded-[2px] p-4 transition-colors ${
                  visibility === 'private'
                    ? 'border-[#F51B6E] bg-[#FFD4E5]/70'
                    : 'border-[#FFADC9] bg-[#FFFFFF] hover:border-[#FF70A6]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="visibility"
                    value="private"
                    checked={visibility === 'private'}
                    onChange={() => setVisibility('private')}
                    className="mt-1 accent-[#F51B6E]"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#4A0D25] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#F51B6E]" />
                      Private — Only Rieke can read this.
                    </p>
                    <p className="text-xs leading-relaxed text-[#872249] mt-1">
                      My feedback is confidential and only accessible to Rieke through the admin dashboard.
                    </p>
                  </div>
                </div>
              </label>
            </div>
          </fieldset>

          {errorMsg ? (
            <p className="text-sm text-[#C40E4D] bg-[#FFD6E6] border border-[#FF85B3] rounded-[2px] px-4 py-3">
              {errorMsg}
            </p>
          ) : null}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#AD3865]">
              {visibility === 'public'
                ? 'Public notes appear after Rieke approves them.'
                : 'Private notes stay strictly between you and Rieke.'}
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submitting ? 'Sending...' : 'Send My Feedback'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
