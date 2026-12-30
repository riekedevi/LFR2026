import React from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Loader2,
  MessageCircle,
  Music,
  PenLine,
  Trash2,
} from 'lucide-react';
import {
  LIMITS,
  buildLetterShareUrl,
  buildWhatsAppShareUrl,
} from '../../lib/constants';
import { createLetter, deleteLetter, updateLetter } from '../../lib/data';
import { LetterPaper } from '../LetterPaper';
import { RichTextEditor } from '../RichTextEditor';
import type {
  LetterRecord,
  LetterStatus,
  MusicTrackRecord,
  SiteSettings,
} from '../../types';

interface AdminLetterEditorProps {
  settings: SiteSettings;
  tracks: MusicTrackRecord[];
  editingLetter: LetterRecord | null;
  onSaved: (saved: LetterRecord) => Promise<void>;
  onDeleted: () => Promise<void>;
  onCancel: () => void;
}

export function AdminLetterEditor({
  settings,
  tracks,
  editingLetter,
  onSaved,
  onDeleted,
  onCancel,
}: AdminLetterEditorProps) {
  const [recipientName, setRecipientName] = React.useState(
    editingLetter?.recipientName || ''
  );
  const [senderName, setSenderName] = React.useState(
    editingLetter?.senderName || settings.defaultSenderName || 'Rieke Devi'
  );
  const [letterTitle, setLetterTitle] = React.useState(
    editingLetter?.letterTitle || ''
  );
  const [greeting, setGreeting] = React.useState(editingLetter?.greeting || '');
  const [letterContent, setLetterContent] = React.useState(
    editingLetter?.letterContent || ''
  );
  const [closingMessage, setClosingMessage] = React.useState(
    editingLetter?.closingMessage || ''
  );
  const [status, setStatus] = React.useState<LetterStatus>(
    editingLetter?.status || 'draft'
  );
  const [musicEnabled, setMusicEnabled] = React.useState(
    editingLetter?.musicEnabled ?? false
  );
  const [musicTrackIds, setMusicTrackIds] = React.useState<string[]>(
    editingLetter?.musicTrackIds || []
  );

  const [tab, setTab] = React.useState<'write' | 'preview'>('write');
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [savedNotice, setSavedNotice] = React.useState<LetterRecord | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setRecipientName(editingLetter?.recipientName || '');
    setSenderName(editingLetter?.senderName || settings.defaultSenderName || 'Rieke Devi');
    setLetterTitle(editingLetter?.letterTitle || '');
    setGreeting(editingLetter?.greeting || '');
    setLetterContent(editingLetter?.letterContent || '');
    setClosingMessage(editingLetter?.closingMessage || '');
    setStatus(editingLetter?.status || 'draft');
    setMusicEnabled(editingLetter?.musicEnabled ?? false);
    setMusicTrackIds(editingLetter?.musicTrackIds || []);
    setSavedNotice(null);
    setErrorMsg('');
    setTab('write');
  }, [editingLetter?.letterId, settings.defaultSenderName]);

  const toggleTrack = (musicId: string) => {
    setMusicTrackIds((prev) =>
      prev.includes(musicId)
        ? prev.filter((id) => id !== musicId)
        : prev.length < LIMITS.musicTrackIdsMax
        ? [...prev, musicId]
        : prev
    );
  };

  const handleSave = async (targetStatus: LetterStatus) => {
    setErrorMsg('');
    if (!recipientName.trim()) {
      setErrorMsg('Please enter a recipient name.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        recipientName,
        senderName: senderName.trim() || 'Rieke Devi',
        letterTitle,
        greeting,
        letterContent,
        closingMessage,
        status: targetStatus,
        musicEnabled,
        musicTrackIds,
      };
      setStatus(targetStatus);

      if (editingLetter) {
        await updateLetter(editingLetter.letterId, editingLetter, payload);
        const updated: LetterRecord = {
          ...editingLetter,
          ...payload,
        };
        setSavedNotice(updated);
        await onSaved(updated);
      } else {
        const created = await createLetter(payload);
        setSavedNotice(created);
        await onSaved(created);
      }
    } catch {
      setErrorMsg('Could not save this letter. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCurrent = async () => {
    if (!editingLetter) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      await deleteLetter(editingLetter.letterId);
      setConfirmDelete(false);
      await onDeleted();
    } catch {
      setErrorMsg('Could not delete this letter. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(buildLetterShareUrl(token));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const activeToken = savedNotice?.uniqueShareToken || editingLetter?.uniqueShareToken;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-[#9E6678] hover:text-[#4A2230] inline-flex items-center gap-1 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to My Letters
          </button>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#4A2230]">
            {editingLetter ? `Edit Letter for ${editingLetter.recipientName}` : 'Create Letter'}
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#F9DCE5] rounded-sm">
          <button
            type="button"
            onClick={() => setTab('write')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-[2px] inline-flex items-center gap-1.5 transition-colors ${
              tab === 'write'
                ? 'bg-[#FFF7F9] text-[#4A2230] shadow-sm'
                : 'text-[#7E4A5B] hover:text-[#4A2230]'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            Write
          </button>
          <button
            type="button"
            onClick={() => setTab('preview')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-[2px] inline-flex items-center gap-1.5 transition-colors ${
              tab === 'preview'
                ? 'bg-[#FFF7F9] text-[#4A2230] shadow-sm'
                : 'text-[#7E4A5B] hover:text-[#4A2230]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
        </div>
      </div>

      {savedNotice ? (
        <div className="bg-[#EEF4F0] border border-[#CFE0D4] rounded-[2px] px-5 py-4 space-y-3">
          <p className="text-sm text-[#4A2230]">
            Letter for <strong>{savedNotice.recipientName}</strong> saved as{' '}
            <span className="capitalize font-medium">{savedNotice.status}</span>.
          </p>
          {activeToken ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-[#3D6B52] bg-white/80 border border-[#CFE0D4] px-3 py-1.5 rounded-[2px] truncate max-w-full">
                {buildLetterShareUrl(activeToken)}
              </span>
              <button
                type="button"
                onClick={() => handleCopyLink(activeToken)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-[#CFE0D4] text-[#4A2230] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#3D6B52]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#3D6B52]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
              {savedNotice.status === 'active' ? (
                <a
                  href={buildWhatsAppShareUrl(activeToken)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 text-xs font-medium bg-[#3D6B52] text-white rounded-[2px] inline-flex items-center gap-1.5 hover:bg-[#2F5741]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Share via WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {errorMsg ? (
        <p className="text-sm text-[#A83254] bg-[#FDE4EC] border border-[#F0B3C6] rounded-[2px] px-4 py-3">
          {errorMsg}
        </p>
      ) : null}

      {tab === 'preview' ? (
        <div className="py-4">
          <LetterPaper
            letter={{
              recipientName: recipientName || 'Recipient Name',
              senderName: senderName || 'Rieke Devi',
              letterTitle,
              greeting,
              letterContent,
              closingMessage,
              createdAt: editingLetter?.createdAt ?? null,
              publishedAt: editingLetter?.publishedAt ?? null,
            }}
            previewMode
          />
        </div>
      ) : (
        <div className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="ed-recipient"
                className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
              >
                Recipient Name <span className="text-[#C95B7E]">*</span>
              </label>
              <input
                id="ed-recipient"
                type="text"
                maxLength={LIMITS.recipientNameMax}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g., Sarah, Aulia, My Best Friend"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] placeholder:text-[#B88696] focus:outline-none focus:border-[#C95B7E]"
              />
            </div>

            <div>
              <label
                htmlFor="ed-sender"
                className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
              >
                Sender Name
              </label>
              <input
                id="ed-sender"
                type="text"
                maxLength={LIMITS.senderNameMax}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] focus:outline-none focus:border-[#C95B7E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="ed-title"
                className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
              >
                Letter Title <span className="normal-case tracking-normal text-[#9E6678]">(optional)</span>
              </label>
              <input
                id="ed-title"
                type="text"
                maxLength={LIMITS.letterTitleMax}
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder="A note before 2027 begins"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] placeholder:text-[#B88696] focus:outline-none focus:border-[#C95B7E]"
              />
            </div>

            <div>
              <label
                htmlFor="ed-greeting"
                className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
              >
                Greeting <span className="normal-case tracking-normal text-[#9E6678]">(optional)</span>
              </label>
              <input
                id="ed-greeting"
                type="text"
                maxLength={LIMITS.greetingMax}
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                placeholder={recipientName ? `Dear ${recipientName},` : 'Dear ...,'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] placeholder:text-[#B88696] focus:outline-none focus:border-[#C95B7E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5">
              Letter Content
            </label>
            <RichTextEditor
              value={letterContent}
              onChange={setLetterContent}
              placeholder="Write your memories, gratitude, lessons learned, and wishes for 2027..."
            />
          </div>

          <div>
            <label
              htmlFor="ed-closing"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Closing Message <span className="normal-case tracking-normal text-[#9E6678]">(optional, appears above your signature)</span>
            </label>
            <textarea
              id="ed-closing"
              rows={2}
              maxLength={LIMITS.closingMessageMax}
              value={closingMessage}
              onChange={(e) => setClosingMessage(e.target.value)}
              placeholder="One last warm wish before signing off..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] placeholder:text-[#B88696] focus:outline-none focus:border-[#C95B7E] resize-y"
            />
          </div>

          {/* Soundtrack Selection */}
          <div className="pt-5 border-t border-[#F2C9D6] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#4A2230] flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#C95B7E]" />
                  A Little Soundtrack for You
                </p>
                <p className="text-xs text-[#9E6678] mt-0.5">
                  Allow the recipient to manually play selected tracks while reading.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#4A2230] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={musicEnabled}
                  onChange={(e) => setMusicEnabled(e.target.checked)}
                  className="accent-[#C95B7E] w-4 h-4"
                />
                Enable music
              </label>
            </div>

            {musicEnabled ? (
              tracks.length === 0 ? (
                <p className="text-xs text-[#9E6678] bg-[#FDF2F4] border border-[#F2C9D6] rounded-[2px] px-4 py-3">
                  No music tracks uploaded yet. Upload audio files in the Music Library first.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {tracks.map((track) => {
                    const checked = musicTrackIds.includes(track.musicId);
                    return (
                      <label
                        key={track.musicId}
                        className={`flex items-start gap-3 p-3 border rounded-[2px] cursor-pointer transition-colors ${
                          checked
                            ? 'border-[#C95B7E] bg-[#FCE4EC]/60'
                            : 'border-[#F2C9D6] hover:border-[#E0A0B4]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTrack(track.musicId)}
                          className="mt-1 accent-[#C95B7E]"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#4A2230] truncate">
                            {track.title}
                          </p>
                          <p className="text-xs text-[#9E6678] truncate">
                            {track.artist}
                            {!track.isActive ? ' · Disabled' : ''}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )
            ) : null}
          </div>

          {/* Save / Publish Footer */}
          <div className="pt-6 border-t border-[#F2C9D6] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#9E6678]">
              <span>
                Current status:{' '}
                <span className="capitalize font-medium text-[#4A2230]">{status}</span>
              </span>

              {editingLetter ? (
                confirmDelete ? (
                  <span className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleDeleteCurrent()}
                      className="px-2.5 py-1 text-xs font-medium bg-[#A83254] text-white rounded-[2px] hover:bg-[#892643] disabled:opacity-50"
                    >
                      {deleting ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-xs text-[#7E4A5B] hover:text-[#4A2230]"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 text-xs text-[#A83254] hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Letter
                  </button>
                )
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('draft')}
                className="px-5 py-2.5 text-sm font-medium border border-[#EAB8C7] text-[#4A2230] rounded-sm hover:border-[#C95B7E] transition-colors disabled:opacity-60"
              >
                Save Draft
              </button>
              {editingLetter?.status === 'active' ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('disabled')}
                  className="px-5 py-2.5 text-sm font-medium border border-[#EAB8C7] text-[#A83254] rounded-sm hover:border-[#A83254] transition-colors disabled:opacity-60"
                >
                  Disable Letter
                </button>
              ) : null}
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('active')}
                className="px-6 py-2.5 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors disabled:opacity-60 inline-flex items-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {editingLetter?.status === 'active' ? 'Save Changes' : 'Publish Letter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
