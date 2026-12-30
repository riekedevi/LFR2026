import React from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  MessageCircle,
  Power,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  GIFT_TYPE_LABELS,
  buildLetterShareUrl,
  buildWhatsAppShareUrl,
  formatDateTime,
  formatShortDate,
} from '../../lib/constants';
import { deleteLetter, markLetterSent, setLetterStatus } from '../../lib/data';
import { LetterPaper } from '../LetterPaper';
import type { LetterRecord, LetterStatus } from '../../types';

interface AdminLettersListProps {
  letters: LetterRecord[];
  onRefresh: () => Promise<void>;
  onCreateNew: () => void;
  onEdit: (letter: LetterRecord) => void;
}

export function AdminLettersList({
  letters,
  onRefresh,
  onCreateNew,
  onEdit,
}: AdminLettersListProps) {
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | LetterStatus>('all');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [previewLetter, setPreviewLetter] = React.useState<LetterRecord | null>(null);
  const [actionError, setActionError] = React.useState('');

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return letters.filter((letter) => {
      if (statusFilter !== 'all' && letter.status !== statusFilter) return false;
      if (!q) return true;
      return (
        letter.recipientName.toLowerCase().includes(q) ||
        letter.letterTitle.toLowerCase().includes(q) ||
        letter.uniqueShareToken.toLowerCase().includes(q)
      );
    });
  }, [letters, search, statusFilter]);

  const handleCopy = async (letter: LetterRecord) => {
    const token = letter.uniqueShareToken;
    const url = buildLetterShareUrl(token);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(token);
      window.setTimeout(() => setCopiedId((curr) => (curr === token ? null : curr)), 2000);
      if (!letter.isSent && letter.status === 'active') {
        await markLetterSent(letter.letterId, true);
        await onRefresh();
      }
    } catch {
      setActionError('Could not copy automatically. Select and copy the URL manually.');
    }
  };

  const handleToggleStatus = async (letter: LetterRecord) => {
    setBusyId(letter.letterId);
    setActionError('');
    try {
      const next: LetterStatus = letter.status === 'active' ? 'disabled' : 'active';
      await setLetterStatus(letter.letterId, next, Boolean(letter.publishedAt));
      await onRefresh();
    } catch {
      setActionError('Could not update letter status. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (letterId: string) => {
    setBusyId(letterId);
    setActionError('');
    try {
      await deleteLetter(letterId);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch {
      setActionError('Could not delete this letter. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const statusLabel = (s: LetterStatus) => {
    if (s === 'active') return 'text-[#3D6B52]';
    if (s === 'disabled') return 'text-[#A83254]';
    return 'text-[#A3506B]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#4A2230]">
            My Letters
          </h1>
          <p className="text-sm text-[#9E6678] mt-1 tabular-nums">
            {letters.length} {letters.length === 1 ? 'letter' : 'letters'} in your archive
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="px-5 py-2.5 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors whitespace-nowrap shrink-0"
        >
          Create Letter
        </button>
      </div>

      {/* Filters & search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F9DCE5] rounded-sm w-fit">
          {(['all', 'active', 'draft', 'disabled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-[2px] capitalize transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab
                  ? 'bg-[#FFF7F9] text-[#4A2230] shadow-sm'
                  : 'text-[#7E4A5B] hover:text-[#4A2230]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#9E6678] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipient or title"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFF7F9] border border-[#EAB8C7] rounded-[2px] text-[#4A2230] placeholder:text-[#B88696] focus:outline-none focus:border-[#C95B7E]"
          />
        </div>
      </div>

      {actionError ? (
        <p className="text-xs text-[#A83254] bg-[#FDE4EC] border border-[#F0B3C6] rounded-[2px] px-4 py-2.5">
          {actionError}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <div className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] py-16 px-6 text-center">
          <p className="font-serif text-2xl text-[#4A2230] mb-2">
            {letters.length === 0 ? 'No letters yet' : 'No matching letters'}
          </p>
          <p className="text-sm text-[#9E6678] mb-6">
            {letters.length === 0
              ? 'Write your first personalized 2026 letter and share its unique link.'
              : 'Try adjusting your search or status filter.'}
          </p>
          {letters.length === 0 ? (
            <button
              type="button"
              onClick={onCreateNew}
              className="px-6 py-2.5 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors"
            >
              Create First Letter
            </button>
          ) : null}
        </div>
      ) : (
        <div className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] divide-y divide-[#F2C9D6]">
          {filtered.map((letter) => {
            const shareUrl = buildLetterShareUrl(letter.uniqueShareToken);
            const isBusy = busyId === letter.letterId;
            return (
              <div key={letter.letterId} className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="font-serif text-2xl text-[#4A2230] leading-tight">
                        {letter.recipientName}
                      </h3>
                      <span className={`text-xs font-medium capitalize ${statusLabel(letter.status)}`}>
                        {letter.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#9E6678] mt-1">
                      {letter.letterTitle || 'Untitled letter'}
                      <span className="mx-2" aria-hidden="true">·</span>
                      Created <span className="tabular-nums">{formatShortDate(letter.createdAt)}</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span className={(letter.accessCount || 0) > 0 ? 'text-[#3D6B52] font-medium' : 'text-[#9E6678]'}>
                        {(letter.accessCount || 0) > 0
                          ? `Read (${letter.accessCount}x${letter.lastReadAt ? ` · last ${formatDateTime(letter.lastReadAt)}` : ''})`
                          : 'Unread'}
                      </span>
                      {letter.isSent ? (
                        <>
                          <span className="mx-2" aria-hidden="true">·</span>
                          <span className="text-[#3D6B52]">Sent</span>
                        </>
                      ) : null}
                      {letter.giftEnabled && letter.giftUrl ? (
                        <>
                          <span className="mx-2" aria-hidden="true">·</span>
                          <span className="text-[#C95B7E]">
                            Gift: {GIFT_TYPE_LABELS[letter.giftType || 'other'] || 'Gift Link'}
                          </span>
                        </>
                      ) : null}
                      {letter.voiceNoteUrl ? (
                        <>
                          <span className="mx-2" aria-hidden="true">·</span>
                          <span className="text-[#7E4A5B]">Voice note</span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopy(letter)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#4A2230] hover:border-[#C95B7E] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      {copiedId === letter.uniqueShareToken ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#3D6B52]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Link
                        </>
                      )}
                    </button>

                    {letter.status === 'active' ? (
                      <a
                        href={buildWhatsAppShareUrl(letter.uniqueShareToken)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (!letter.isSent) {
                            void markLetterSent(letter.letterId, true).then(onRefresh);
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#4A2230] hover:border-[#3D6B52] hover:text-[#3D6B52] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setPreviewLetter(letter)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#7E4A5B] hover:text-[#4A2230] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview
                    </button>

                    <button
                      type="button"
                      onClick={() => onEdit(letter)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#7E4A5B] hover:text-[#4A2230] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleStatus(letter)}
                      className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#7E4A5B] hover:text-[#4A2230] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50 transition-colors"
                    >
                      <Power className="w-3.5 h-3.5" />
                      {letter.status === 'active'
                        ? 'Disable'
                        : letter.status === 'disabled'
                        ? 'Reactivate'
                        : 'Publish'}
                    </button>

                    {confirmDeleteId === letter.letterId ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(letter.letterId)}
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
                        aria-label={`Delete letter for ${letter.recipientName}`}
                        onClick={() => setConfirmDeleteId(letter.letterId)}
                        className="p-1.5 text-[#9E6678] hover:text-[#A83254] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Unique share URL display */}
                <div className="flex items-center gap-2 text-xs text-[#9E6678] bg-[#FDF2F4] px-3 py-2 rounded-[2px] border border-[#F2C9D6]/70 overflow-hidden">
                  <span className="uppercase tracking-[0.12em] text-[10px] shrink-0">URL</span>
                  <span className="font-mono text-[11px] text-[#7E4A5B] truncate select-all">
                    {shareUrl}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewLetter ? (
        <div
          className="fixed inset-0 z-50 bg-[#4A2230]/45 backdrop-blur-[2px] overflow-y-auto px-4 py-10"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview letter for ${previewLetter.recipientName}`}
        >
          <div className="max-w-[780px] mx-auto">
            <div className="flex items-center justify-between bg-[#FDF2F4] border border-[#F2C9D6] px-5 py-3 mb-4 rounded-[2px]">
              <p className="text-xs text-[#7E4A5B]">
                Previewing letter for{' '}
                <strong className="font-medium text-[#4A2230]">
                  {previewLetter.recipientName}
                </strong>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="capitalize">{previewLetter.status}</span>
              </p>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewLetter(null)}
                className="p-1 text-[#7E4A5B] hover:text-[#4A2230]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <LetterPaper letter={previewLetter} previewMode />
          </div>
        </div>
      ) : null}
    </div>
  );
}
