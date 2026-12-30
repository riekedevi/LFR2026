import { ArrowUpRight } from 'lucide-react';
import { formatShortDate } from '../../lib/constants';
import type { AdminSection, FeedbackRecord, LetterRecord } from '../../types';

interface AdminOverviewProps {
  letters: LetterRecord[];
  feedback: FeedbackRecord[];
  onNavigateSection: (section: AdminSection) => void;
  onEditLetter: (letter: LetterRecord) => void;
}

export function AdminOverview({
  letters,
  feedback,
  onNavigateSection,
  onEditLetter,
}: AdminOverviewProps) {
  const activeCount = letters.filter((l) => l.status === 'active').length;
  const disabledCount = letters.filter((l) => l.status === 'disabled').length;
  const draftCount = letters.filter((l) => l.status === 'draft').length;
  const readLettersCount = letters.filter((l) => (l.accessCount || 0) > 0).length;
  const totalAccessCount = letters.reduce((sum, l) => sum + (l.accessCount || 0), 0);

  const publicFeedbackCount = feedback.filter((f) => f.visibility === 'public').length;
  const privateFeedbackCount = feedback.filter((f) => f.visibility === 'private').length;
  const pendingPublicCount = feedback.filter(
    (f) => f.visibility === 'public' && f.moderationStatus === 'pending'
  ).length;

  const stats = [
    { label: 'Total letters', value: letters.length },
    { label: 'Active letters', value: activeCount },
    { label: 'Already read', value: readLettersCount },
    { label: 'Total opens', value: totalAccessCount },
    { label: 'Draft letters', value: draftCount },
    { label: 'Disabled letters', value: disabledCount },
    { label: 'Public feedback', value: publicFeedbackCount },
    { label: 'Private feedback', value: privateFeedbackCount },
  ];

  const recentLetters = letters.slice(0, 6);
  const recentFeedback = feedback.slice(0, 5);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#4A0D25]">
            Overview
          </h1>
          <p className="text-sm text-[#AD3865] mt-1">
            A quiet snapshot of your 2026 letter archive.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateSection('recap')}
            className="px-4 py-2.5 text-sm font-medium border border-[#FF8FB8] bg-[#FFFFFF] text-[#4A0D25] rounded-sm hover:border-[#F51B6E] transition-colors whitespace-nowrap shrink-0"
          >
            Sent Links Recap
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('create')}
            className="px-5 py-2.5 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors whitespace-nowrap shrink-0"
          >
            Create Letter
          </button>
        </div>
      </div>

      {/* KPI Grid (Single-elevation, hairline dividers, tabular figures) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#FFADC9] bg-[#FFFFFF] rounded-[2px]">
        {stats.map((stat, idx) => (
          <div
            key={stat.label}
            className={`p-5 sm:p-6 ${idx % 2 === 1 ? 'border-l border-[#FFADC9]' : ''} ${
              idx >= 2 ? 'border-t border-[#FFADC9]' : ''
            } lg:border-t-0 ${idx >= 4 ? 'lg:border-t lg:border-[#FFADC9]' : ''} ${
              idx % 4 !== 0 ? 'lg:border-l lg:border-[#FFADC9]' : 'lg:border-l-0'
            }`}
          >
            <p className="text-xs text-[#AD3865] mb-2">{stat.label}</p>
            <p className="font-serif text-3xl sm:text-4xl font-medium text-[#4A0D25] tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {pendingPublicCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFD4E5] border border-[#FF8FB8] rounded-[2px] px-5 py-4">
          <p className="text-sm text-[#4A0D25]">
            <span className="font-medium tabular-nums">{pendingPublicCount}</span> public{' '}
            {pendingPublicCount === 1 ? 'note is' : 'notes are'} waiting for your review before appearing on Words Left Behind.
          </p>
          <button
            type="button"
            onClick={() => onNavigateSection('public-feedback')}
            className="text-xs font-medium uppercase tracking-[0.12em] text-[#F51B6E] hover:text-[#4A0D25] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            Review Public Notes
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Recent Letters */}
        <section className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#FFADC9]">
            <h2 className="font-serif text-xl text-[#4A0D25]">Recent Letters</h2>
            <button
              type="button"
              onClick={() => onNavigateSection('letters')}
              className="text-xs text-[#AD3865] hover:text-[#4A0D25] transition-colors"
            >
              View all
            </button>
          </div>

          {recentLetters.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-[#AD3865] mb-4">
                No letters written yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigateSection('create')}
                className="text-xs uppercase tracking-[0.14em] text-[#F51B6E] hover:text-[#4A0D25]"
              >
                Write your first letter
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#FFADC9]">
              {recentLetters.map((letter) => (
                <div
                  key={letter.letterId}
                  onClick={() => onEditLetter(letter)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onEditLetter(letter);
                  }}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FFE8F1] cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#4A0D25] truncate">
                      {letter.recipientName}
                    </p>
                    <p className="text-xs text-[#AD3865] truncate mt-0.5">
                      {letter.letterTitle || 'Untitled letter'}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatShortDate(letter.createdAt)}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0 text-xs tabular-nums">
                    <span className={(letter.accessCount || 0) > 0 ? 'text-[#3D6B52] font-medium' : 'text-[#AD3865]'}>
                      {(letter.accessCount || 0) > 0 ? `Read · ${letter.accessCount}x` : 'Unread'}
                    </span>
                    <span className="mx-1.5 text-[#FF70A6]" aria-hidden="true">·</span>
                    <span className="capitalize text-[#872249]">{letter.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Feedback */}
        <section className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#FFADC9]">
            <h2 className="font-serif text-xl text-[#4A0D25]">Recent Notes</h2>
            <button
              type="button"
              onClick={() => onNavigateSection('feedback')}
              className="text-xs text-[#AD3865] hover:text-[#4A0D25] transition-colors"
            >
              View all
            </button>
          </div>

          {recentFeedback.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-[#AD3865]">
                Notes from recipients will appear here once they write back.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#FFADC9]">
              {recentFeedback.map((fb) => (
                <div key={fb.feedbackId} className="px-6 py-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#AD3865] mb-1.5">
                    <span>
                      <strong className="font-medium text-[#4A0D25]">
                        {fb.displayName || 'Anonymous'}
                      </strong>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      for {fb.recipientName}
                    </span>
                    <span className="capitalize shrink-0">
                      {fb.visibility}
                    </span>
                  </div>
                  <p className="text-sm text-[#751A3E] line-clamp-2 leading-relaxed">
                    {fb.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
