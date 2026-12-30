import React from 'react';
import {
  Check,
  EyeOff,
  Globe,
  Lock,
  Mic,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatEditorialDate } from '../../lib/constants';
import { deleteFeedbackItem, moderateFeedbackItem } from '../../lib/data';
import { VoiceNoteInlinePlayer } from '../VoiceNoteInlinePlayer';
import type { FeedbackRecord, ModerationStatus } from '../../types';

interface AdminFeedbackPanelProps {
  mode: 'all' | 'public' | 'private';
  feedback: FeedbackRecord[];
  onRefresh: () => Promise<void>;
}

export function AdminFeedbackPanel({
  mode,
  feedback,
  onRefresh,
}: AdminFeedbackPanelProps) {
  const [search, setSearch] = React.useState('');
  const [visibilityTab, setVisibilityTab] = React.useState<'all' | 'public' | 'private'>(
    mode
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    setVisibilityTab(mode);
  }, [mode]);

  const effectiveVisibility = mode === 'all' ? visibilityTab : mode;

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return feedback.filter((item) => {
      if (effectiveVisibility !== 'all' && item.visibility !== effectiveVisibility) {
        return false;
      }
      if (!q) return true;
      return (
        item.recipientName.toLowerCase().includes(q) ||
        item.letterTitle.toLowerCase().includes(q) ||
        item.displayName.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [feedback, effectiveVisibility, search]);

  const handleModerate = async (item: FeedbackRecord, status: ModerationStatus) => {
    setBusyId(item.feedbackId);
    setErrorMsg('');
    try {
      await moderateFeedbackItem(item, status);
      await onRefresh();
    } catch {
      setErrorMsg('Could not update feedback status. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: FeedbackRecord) => {
    setBusyId(item.feedbackId);
    setErrorMsg('');
    try {
      await deleteFeedbackItem(item);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch {
      setErrorMsg('Could not delete this feedback entry.');
    } finally {
      setBusyId(null);
    }
  };

  const heading =
    mode === 'public'
      ? 'Public Feedback'
      : mode === 'private'
      ? 'Private Feedback'
      : 'All Feedback';

  const subtitle =
    mode === 'public'
      ? 'Approve, hide, or reject public notes before they appear on Words Left Behind.'
      : mode === 'private'
      ? 'Confidential messages readable only by you. Never shown publicly.'
      : 'Every public and private note left by your recipients.';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#4A0D25]">
          {heading}
        </h1>
        <p className="text-sm text-[#AD3865] mt-1">{subtitle}</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {mode === 'all' ? (
          <div className="inline-flex items-center gap-1 p-1 bg-[#FFC4DC] rounded-sm w-fit">
            {(['all', 'public', 'private'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setVisibilityTab(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-[2px] capitalize transition-colors ${
                  visibilityTab === t
                    ? 'bg-[#FFFFFF] text-[#4A0D25] shadow-sm'
                    : 'text-[#872249] hover:text-[#4A0D25]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#AD3865] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'note' : 'notes'}
          </p>
        )}

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#AD3865] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipient, letter, or message"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
          />
        </div>
      </div>

      {errorMsg ? (
        <p className="text-xs text-[#C40E4D] bg-[#FFD6E6] border border-[#FF85B3] rounded-[2px] px-4 py-2.5">
          {errorMsg}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] py-16 px-6 text-center">
          <p className="font-serif text-2xl text-[#4A0D25] mb-2">
            No feedback notes here yet
          </p>
          <p className="text-sm text-[#AD3865]">
            Messages submitted from your active letters will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] divide-y divide-[#FFADC9]">
          {filtered.map((item) => {
            const isBusy = busyId === item.feedbackId;
            return (
              <article key={item.feedbackId} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                      <span className="font-medium text-[#4A0D25]">
                        {item.displayName || 'Anonymous'}
                      </span>
                      <span className="text-[#FF70A6]" aria-hidden="true">·</span>
                      <span className="text-xs text-[#872249] inline-flex items-center gap-1">
                        {item.visibility === 'public' ? (
                          <>
                            <Globe className="w-3.5 h-3.5 text-[#F51B6E]" />
                            Public
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 text-[#AD3865]" />
                            Private (Admin only)
                          </>
                        )}
                      </span>
                      {item.voiceNoteId ? (
                        <>
                          <span className="text-[#FF70A6]" aria-hidden="true">·</span>
                          <span className="text-xs text-[#F51B6E] font-medium inline-flex items-center gap-1">
                            <Mic className="w-3 h-3" />
                            Voice note
                          </span>
                        </>
                      ) : null}
                      {item.visibility === 'public' ? (
                        <>
                          <span className="text-[#FF70A6]" aria-hidden="true">·</span>
                          <span
                            className={`text-xs font-medium capitalize ${
                              item.moderationStatus === 'approved'
                                ? 'text-[#3D6B52]'
                                : item.moderationStatus === 'rejected'
                                ? 'text-[#C40E4D]'
                                : 'text-[#B81D5A]'
                            }`}
                          >
                            {item.moderationStatus}
                          </span>
                        </>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#AD3865]">
                      Letter for <strong className="font-normal text-[#872249]">{item.recipientName}</strong>
                      {item.letterTitle ? ` (${item.letterTitle})` : ''}
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatEditorialDate(item.createdAt)}</span>
                    </p>
                  </div>

                  {/* Moderation Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.visibility === 'public' ? (
                      <>
                        {item.moderationStatus !== 'approved' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleModerate(item, 'approved')}
                            className="px-3 py-1.5 text-xs font-medium bg-[#3D6B52] text-white rounded-[2px] hover:bg-[#2F5741] inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleModerate(item, 'hidden')}
                            className="px-3 py-1.5 text-xs font-medium border border-[#FF8FB8] text-[#872249] rounded-[2px] hover:text-[#4A0D25] inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            Hide
                          </button>
                        )}
                        {item.moderationStatus !== 'rejected' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleModerate(item, 'rejected')}
                            className="px-3 py-1.5 text-xs font-medium border border-[#FF8FB8] text-[#C40E4D] rounded-[2px] hover:border-[#C40E4D] inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        ) : null}
                      </>
                    ) : null}

                    {confirmDeleteId === item.feedbackId ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(item)}
                          className="px-2.5 py-1.5 text-xs font-medium bg-[#C40E4D] text-white rounded-[2px] hover:bg-[#9E0B3E] disabled:opacity-50"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-[#872249] hover:text-[#4A0D25]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label="Delete feedback"
                        onClick={() => setConfirmDeleteId(item.feedbackId)}
                        className="p-1.5 text-[#AD3865] hover:text-[#C40E4D] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {item.message ? (
                  <p className="text-[15px] leading-[1.75] text-[#520F2A] whitespace-pre-wrap break-words max-w-[75ch]">
                    {item.message}
                  </p>
                ) : null}

                {item.voiceNoteId ? (
                  <div className="max-w-md">
                    <VoiceNoteInlinePlayer
                      voiceNoteId={item.voiceNoteId}
                      mimeType={item.voiceNoteMimeType}
                      durationSec={item.voiceNoteDurationSec}
                      label={`Voice note dari ${item.displayName || item.recipientName}`}
                    />
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
