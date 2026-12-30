import React from 'react';
import {
  Check,
  EyeOff,
  Globe,
  Lock,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatEditorialDate } from '../../lib/constants';
import { deleteFeedbackItem, moderateFeedbackItem } from '../../lib/data';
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
        <h1 className="font-serif text-3xl sm:text-4xl text-[#4A2230]">
          {heading}
        </h1>
        <p className="text-sm text-[#9E6678] mt-1">{subtitle}</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {mode === 'all' ? (
          <div className="inline-flex items-center gap-1 p-1 bg-[#F9DCE5] rounded-sm w-fit">
            {(['all', 'public', 'private'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setVisibilityTab(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-[2px] capitalize transition-colors ${
                  visibilityTab === t
                    ? 'bg-[#FFF7F9] text-[#4A2230] shadow-sm'
                    : 'text-[#7E4A5B] hover:text-[#4A2230]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#9E6678] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'note' : 'notes'}
          </p>
        )}

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#9E6678] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipient, letter, or message"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFF7F9] border border-[#EAB8C7] rounded-[2px] text-[#4A2230] placeholder:text-[#B88696] focus:outline-none focus:border-[#C95B7E]"
          />
        </div>
      </div>

      {errorMsg ? (
        <p className="text-xs text-[#A83254] bg-[#FDE4EC] border border-[#F0B3C6] rounded-[2px] px-4 py-2.5">
          {errorMsg}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <div className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] py-16 px-6 text-center">
          <p className="font-serif text-2xl text-[#4A2230] mb-2">
            No feedback notes here yet
          </p>
          <p className="text-sm text-[#9E6678]">
            Messages submitted from your active letters will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] divide-y divide-[#F2C9D6]">
          {filtered.map((item) => {
            const isBusy = busyId === item.feedbackId;
            return (
              <article key={item.feedbackId} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                      <span className="font-medium text-[#4A2230]">
                        {item.displayName || 'Anonymous'}
                      </span>
                      <span className="text-[#E0A0B4]" aria-hidden="true">·</span>
                      <span className="text-xs text-[#7E4A5B] inline-flex items-center gap-1">
                        {item.visibility === 'public' ? (
                          <>
                            <Globe className="w-3.5 h-3.5 text-[#C95B7E]" />
                            Public
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 text-[#9E6678]" />
                            Private (Admin only)
                          </>
                        )}
                      </span>
                      {item.visibility === 'public' ? (
                        <>
                          <span className="text-[#E0A0B4]" aria-hidden="true">·</span>
                          <span
                            className={`text-xs font-medium capitalize ${
                              item.moderationStatus === 'approved'
                                ? 'text-[#3D6B52]'
                                : item.moderationStatus === 'rejected'
                                ? 'text-[#A83254]'
                                : 'text-[#A3506B]'
                            }`}
                          >
                            {item.moderationStatus}
                          </span>
                        </>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#9E6678]">
                      Letter for <strong className="font-normal text-[#7E4A5B]">{item.recipientName}</strong>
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
                            className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] text-[#7E4A5B] rounded-[2px] hover:text-[#4A2230] inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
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
                            className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] text-[#A83254] rounded-[2px] hover:border-[#A83254] inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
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
                          className="px-2.5 py-1.5 text-xs font-medium bg-[#A83254] text-white rounded-[2px] hover:bg-[#892643] disabled:opacity-50"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-[#7E4A5B] hover:text-[#4A2230]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label="Delete feedback"
                        onClick={() => setConfirmDeleteId(item.feedbackId)}
                        className="p-1.5 text-[#9E6678] hover:text-[#A83254] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-[15px] leading-[1.75] text-[#512635] whitespace-pre-wrap break-words max-w-[75ch]">
                  {item.message}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
