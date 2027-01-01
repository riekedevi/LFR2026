import React from 'react';
import {
  Check,
  Copy,
  Edit3,
  MessageCircle,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import {
  GIFT_TYPE_LABELS,
  buildLetterShareUrl,
  buildWhatsAppShareUrl,
  formatDateTime,
} from '../../lib/constants';
import { deleteLetter, markLetterSent } from '../../lib/data';
import type { FeedbackRecord, LetterRecord } from '../../types';

interface AdminLinkRecapProps {
  letters: LetterRecord[];
  feedback: FeedbackRecord[];
  onRefresh: () => Promise<void>;
  onEditLetter: (letter: LetterRecord) => void;
}

type RecapFilter = 'all' | 'read' | 'unread' | 'sent' | 'unsent';

export function AdminLinkRecap({
  letters,
  feedback,
  onRefresh,
  onEditLetter,
}: AdminLinkRecapProps) {
  const [search, setSearch] = React.useState('');
  const [filter, setFilter] = React.useState<RecapFilter>('all');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [recapCopied, setRecapCopied] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState('');

  // Map feedback counts by letterId
  const feedbackCountByLetter = React.useMemo(() => {
    const map = new Map<string, number>();
    feedback.forEach((f) => {
      map.set(f.letterId, (map.get(f.letterId) || 0) + 1);
    });
    return map;
  }, [feedback]);

  const readCount = letters.filter((l) => (l.accessCount || 0) > 0).length;
  const sentCount = letters.filter((l) => Boolean(l.isSent)).length;
  const activeLetters = letters.filter((l) => l.status === 'active');
  const unreadActiveCount = activeLetters.filter((l) => (l.accessCount || 0) === 0).length;
  const totalOpens = letters.reduce((sum, l) => sum + (l.accessCount || 0), 0);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return letters.filter((letter) => {
      const hasRead = (letter.accessCount || 0) > 0;
      const isSent = Boolean(letter.isSent);

      if (filter === 'read' && !hasRead) return false;
      if (filter === 'unread' && hasRead) return false;
      if (filter === 'sent' && !isSent) return false;
      if (filter === 'unsent' && isSent) return false;

      if (!q) return true;
      return (
        letter.recipientName.toLowerCase().includes(q) ||
        letter.letterTitle.toLowerCase().includes(q) ||
        letter.uniqueShareToken.toLowerCase().includes(q)
      );
    });
  }, [letters, filter, search]);

  const handleToggleSent = async (letter: LetterRecord) => {
    setBusyId(letter.letterId);
    setErrorMsg('');
    try {
      await markLetterSent(letter.letterId, !letter.isSent);
      await onRefresh();
    } catch {
      setErrorMsg('Could not update sent status. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyAndOptionallyMark = async (letter: LetterRecord) => {
    const url = buildLetterShareUrl(letter.uniqueShareToken);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(letter.letterId);
      window.setTimeout(() => setCopiedId((c) => (c === letter.letterId ? null : c)), 2000);
      if (!letter.isSent && letter.status === 'active') {
        await markLetterSent(letter.letterId, true);
        await onRefresh();
      }
    } catch {
      setErrorMsg('Could not copy link automatically.');
    }
  };

  const handleWhatsApp = async (letter: LetterRecord) => {
    if (!letter.isSent && letter.status === 'active') {
      try {
        await markLetterSent(letter.letterId, true);
        await onRefresh();
      } catch {
        // Non-blocking
      }
    }
  };

  const handleCopyFullRecap = async () => {
    const lines = [
      'Hello 2027, From Rieke — Sent Links Recap',
      `Total letters: ${letters.length} | Sent: ${sentCount} | Read: ${readCount} | Total opens: ${totalOpens}`,
      '',
      ...filtered.map((letter, idx) => {
        const readStatus =
          (letter.accessCount || 0) > 0
            ? `READ (${letter.accessCount}x, last ${formatDateTime(letter.lastReadAt)})`
            : 'UNREAD';
        const sentStatus = letter.isSent ? 'SENT' : 'NOT SENT';
        const fbCount = feedbackCountByLetter.get(letter.letterId) || 0;
        const url = buildLetterShareUrl(letter.uniqueShareToken);
        return `${idx + 1}. ${letter.recipientName} — [${letter.status.toUpperCase()} | ${sentStatus} | ${readStatus} | ${fbCount} reply]\n   ${url}`;
      }),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setRecapCopied(true);
      window.setTimeout(() => setRecapCopied(false), 2500);
    } catch {
      setErrorMsg('Could not copy recap to clipboard.');
    }
  };

  const handleDelete = async (letterId: string) => {
    setBusyId(letterId);
    setErrorMsg('');
    try {
      await deleteLetter(letterId);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch {
      setErrorMsg('Could not delete this letter.');
    } finally {
      setBusyId(null);
    }
  };

  const summary = [
    { label: 'Active links', value: activeLetters.length },
    { label: 'Marked sent', value: sentCount },
    { label: 'Already read', value: readCount },
    { label: 'Waiting to be read', value: unreadActiveCount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#4A0D25]">
            Sent Links &amp; Readers
          </h1>
          <p className="text-sm text-[#AD3865] mt-1">
            Recap of every letter link you&apos;ve sent and who has already opened and read it.
          </p>
        </div>

        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => void handleCopyFullRecap()}
          className="px-4 py-2.5 text-xs font-medium border border-[#FF8FB8] bg-[#FFFFFF] text-[#4A0D25] rounded-sm hover:border-[#F51B6E] inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          {recapCopied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#3D6B52]" />
              Recap Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy Full Recap
            </>
          )}
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#FFADC9] bg-[#FFFFFF] rounded-[2px]">
        {summary.map((item, idx) => (
          <div
            key={item.label}
            className={`p-5 ${idx % 2 === 1 ? 'border-l border-[#FFADC9]' : ''} ${
              idx >= 2 ? 'border-t border-[#FFADC9]' : ''
            } lg:border-t-0 ${idx !== 0 ? 'lg:border-l lg:border-[#FFADC9]' : ''}`}
          >
            <p className="text-xs text-[#AD3865] mb-1.5">{item.label}</p>
            <p className="font-serif text-3xl font-medium text-[#4A0D25] tabular-nums">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#FFC4DC] rounded-sm w-fit">
          {([
            ['all', 'All'],
            ['read', 'Read'],
            ['unread', 'Unread'],
            ['sent', 'Sent'],
            ['unsent', 'Not Sent'],
          ] as [RecapFilter, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 ${
                filter === id
                  ? 'bg-[#FFFFFF] text-[#4A0D25] shadow-sm'
                  : 'text-[#872249] hover:text-[#4A0D25]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#AD3865] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipient name"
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
        <div className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] py-14 px-6 text-center">
          <p className="font-serif text-2xl text-[#4A0D25] mb-1">
            No letters match this view
          </p>
          <p className="text-sm text-[#AD3865]">
            Try switching filters or create a new letter first.
          </p>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-[#FFADC9] bg-[#FFE8F1] text-[11px] uppercase tracking-[0.12em] text-[#AD3865]">
                <th className="py-3.5 px-5 font-medium">Recipient</th>
                <th className="py-3.5 px-4 font-medium">Sent</th>
                <th className="py-3.5 px-4 font-medium">Read Status</th>
                <th className="py-3.5 px-4 font-medium text-right">Replies</th>
                <th className="py-3.5 px-4 font-medium">Share Link</th>
                <th className="py-3.5 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FFADC9] text-sm">
              {filtered.map((letter) => {
                const hasRead = (letter.accessCount || 0) > 0;
                const replies = feedbackCountByLetter.get(letter.letterId) || 0;
                const url = buildLetterShareUrl(letter.uniqueShareToken);
                const isBusy = busyId === letter.letterId;

                return (
                  <tr
                    key={letter.letterId}
                    className="hover:bg-[#FFE8F1]/60 transition-colors"
                  >
                    <td className="py-4 px-5">
                      <p className="font-medium text-[#4A0D25]">
                        {letter.recipientName}
                      </p>
                      <p className="text-xs text-[#AD3865] truncate max-w-[240px] mt-0.5">
                        {letter.letterTitle || 'Untitled'}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="capitalize">{letter.status}</span>
                        {letter.giftEnabled && letter.giftUrl ? (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="text-[#F51B6E]">
                              {GIFT_TYPE_LABELS[letter.giftType || 'other'] || 'Gift'}
                            </span>
                          </>
                        ) : null}
                        {letter.voiceNoteId || letter.voiceNoteUrl ? (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="text-[#F51B6E]">Voice note</span>
                          </>
                        ) : null}
                      </p>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleSent(letter)}
                        className={`text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
                          letter.isSent
                            ? 'text-[#3D6B52] hover:text-[#4A0D25]'
                            : 'text-[#AD3865] hover:text-[#F51B6E]'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        {letter.isSent ? 'Sent' : 'Mark sent'}
                      </button>
                      {letter.isSent && letter.sentAt ? (
                        <p className="text-[11px] text-[#AD3865] tabular-nums mt-0.5">
                          {formatDateTime(letter.sentAt)}
                        </p>
                      ) : null}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      {hasRead ? (
                        <div>
                          <p className="text-xs font-medium text-[#3D6B52] tabular-nums">
                            Read · {letter.accessCount}x
                          </p>
                          <p className="text-[11px] text-[#AD3865] tabular-nums mt-0.5">
                            Last: {formatDateTime(letter.lastReadAt)}
                          </p>
                          {letter.firstReadAt && letter.accessCount > 1 ? (
                            <p className="text-[11px] text-[#D17097] tabular-nums">
                              First: {formatDateTime(letter.firstReadAt)}
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-[#AD3865]">Not read yet</span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-right tabular-nums text-xs text-[#872249]">
                      {replies}
                    </td>

                    <td className="py-4 px-4 max-w-[210px]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-[#872249] truncate">
                          /letter/{letter.uniqueShareToken.slice(0, 10)}…
                        </span>
                        <button
                          type="button"
                          title={url}
                          onClick={() => void handleCopyAndOptionallyMark(letter)}
                          className="p-1 text-[#872249] hover:text-[#4A0D25] shrink-0"
                          aria-label={`Copy link for ${letter.recipientName}`}
                        >
                          {copiedId === letter.letterId ? (
                            <Check className="w-3.5 h-3.5 text-[#3D6B52]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {letter.status === 'active' ? (
                          <a
                            href={buildWhatsAppShareUrl(letter.uniqueShareToken)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => void handleWhatsApp(letter)}
                            title="Send via WhatsApp"
                            className="p-1.5 text-[#872249] hover:text-[#3D6B52] transition-colors"
                            aria-label={`Send link to ${letter.recipientName} via WhatsApp`}
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onEditLetter(letter)}
                          title="Edit letter"
                          className="p-1.5 text-[#872249] hover:text-[#4A0D25] transition-colors"
                          aria-label={`Edit letter for ${letter.recipientName}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {confirmDeleteId === letter.letterId ? (
                          <div className="inline-flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(letter.letterId)}
                              className="px-2 py-1 text-[11px] font-medium bg-[#C40E4D] text-white rounded-[2px]"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-1 text-[11px] text-[#872249]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(letter.letterId)}
                            title="Delete letter"
                            className="p-1.5 text-[#AD3865] hover:text-[#C40E4D] transition-colors"
                            aria-label={`Delete letter for ${letter.recipientName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[11px] text-[#AD3865]">
        Tip: Copying a link or clicking WhatsApp on an active letter automatically marks it as Sent. Read status updates the moment a recipient clicks &ldquo;Open Your Letter&rdquo;.
      </p>
    </div>
  );
}
