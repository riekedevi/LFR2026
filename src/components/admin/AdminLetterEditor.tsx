import React from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Gift,
  Loader2,
  MessageCircle,
  Mic,
  Music,
  PenLine,
  Trash2,
} from 'lucide-react';
import {
  LIMITS,
  buildLetterShareUrl,
  buildWhatsAppShareUrl,
} from '../../lib/constants';
import {
  createLetter,
  deleteLetter,
  removeVoiceNoteObject,
  updateLetter,
} from '../../lib/data';
import { resolveFlowerDesignId } from '../../lib/flowers';
import { deleteVoiceNoteRecord, saveLetterVoiceNote } from '../../lib/voiceNote';
import { GiftLetterCard } from '../GiftLetterCard';
import { LetterDownloadModal } from '../LetterDownloadModal';
import { LetterPaper } from '../LetterPaper';
import { RichTextEditor } from '../RichTextEditor';
import { VoiceNoteCard } from '../VoiceNoteCard';
import { FlowerDesignPicker } from './FlowerDesignPicker';
import { VoiceNoteComposer, type VoiceNoteDraft } from './VoiceNoteComposer';
import type {
  FlowerDesignId,
  GiftType,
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
  const [flowerDesign, setFlowerDesign] = React.useState<FlowerDesignId>(
    resolveFlowerDesignId(editingLetter?.flowerDesign)
  );
  const [giftEnabled, setGiftEnabled] = React.useState<boolean>(
    editingLetter?.giftEnabled ?? false
  );
  const [giftType, setGiftType] = React.useState<GiftType>(
    editingLetter?.giftType && editingLetter.giftType !== 'none'
      ? editingLetter.giftType
      : 'shopeepay'
  );
  const [giftUrl, setGiftUrl] = React.useState<string>(editingLetter?.giftUrl || '');
  const [giftMessage, setGiftMessage] = React.useState<string>(
    editingLetter?.giftMessage || ''
  );
  const [voiceNoteDraft, setVoiceNoteDraft] = React.useState<VoiceNoteDraft>({
    pendingFile: null,
    pendingDurationSec: 0,
    removeExisting: false,
  });
  const [uploadPct, setUploadPct] = React.useState(0);
  const [previewMode, setPreviewMode] = React.useState<'written' | 'voicenote'>('written');
  const [pendingPreviewUrl, setPendingPreviewUrl] = React.useState('');

  React.useEffect(() => {
    if (!voiceNoteDraft.pendingFile) {
      setPendingPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(voiceNoteDraft.pendingFile);
    setPendingPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [voiceNoteDraft.pendingFile]);

  const [tab, setTab] = React.useState<'write' | 'preview'>('write');
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [savedNotice, setSavedNotice] = React.useState<LetterRecord | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [downloadOpen, setDownloadOpen] = React.useState(false);

  const justSavedIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (editingLetter?.letterId && justSavedIdRef.current === editingLetter.letterId) {
      justSavedIdRef.current = null;
      return;
    }
    setRecipientName(editingLetter?.recipientName || '');
    setSenderName(editingLetter?.senderName || settings.defaultSenderName || 'Rieke Devi');
    setLetterTitle(editingLetter?.letterTitle || '');
    setGreeting(editingLetter?.greeting || '');
    setLetterContent(editingLetter?.letterContent || '');
    setClosingMessage(editingLetter?.closingMessage || '');
    setStatus(editingLetter?.status || 'draft');
    setMusicEnabled(editingLetter?.musicEnabled ?? false);
    setMusicTrackIds(editingLetter?.musicTrackIds || []);
    setFlowerDesign(resolveFlowerDesignId(editingLetter?.flowerDesign));
    setGiftEnabled(editingLetter?.giftEnabled ?? false);
    setGiftType(
      editingLetter?.giftType && editingLetter.giftType !== 'none'
        ? editingLetter.giftType
        : 'shopeepay'
    );
    setGiftUrl(editingLetter?.giftUrl || '');
    setGiftMessage(editingLetter?.giftMessage || '');
    setVoiceNoteDraft({ pendingFile: null, pendingDurationSec: 0, removeExisting: false });
    setUploadPct(0);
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
    if (giftEnabled) {
      const trimmedGiftUrl = giftUrl.trim();
      if (!trimmedGiftUrl) {
        setErrorMsg('Please paste your ShopeePay or DANA Kaget link, or turn off Gift Letter.');
        return;
      }
      if (!trimmedGiftUrl.startsWith('https://')) {
        setErrorMsg('Gift link must start with https://');
        return;
      }
    }

    setSaving(true);
    setUploadPct(0);
    try {
      const basePayload = {
        recipientName,
        senderName: senderName.trim() || 'Rieke Devi',
        letterTitle,
        greeting,
        letterContent,
        closingMessage,
        status: targetStatus,
        musicEnabled,
        musicTrackIds,
        flowerDesign,
        giftEnabled,
        giftType: giftEnabled ? giftType : ('none' as GiftType),
        giftUrl: giftEnabled ? giftUrl.trim() : '',
        giftMessage: giftEnabled ? giftMessage.trim() : '',
      };
      setStatus(targetStatus);

      if (editingLetter) {
        let nextVnId = editingLetter.voiceNoteId || '';
        let nextVnMime = editingLetter.voiceNoteMimeType || '';
        let nextVnUrl = editingLetter.voiceNoteUrl || '';
        let nextVnPath = editingLetter.voiceNoteStoragePath || '';
        let nextVnDur = editingLetter.voiceNoteDurationSec || 0;
        const oldVnIdToRemove =
          (voiceNoteDraft.pendingFile || voiceNoteDraft.removeExisting) && nextVnId
            ? nextVnId
            : '';
        const oldPathToRemove =
          (voiceNoteDraft.pendingFile || voiceNoteDraft.removeExisting) && nextVnPath
            ? nextVnPath
            : '';

        if (voiceNoteDraft.pendingFile) {
          const savedVn = await saveLetterVoiceNote(
            editingLetter.letterId,
            voiceNoteDraft.pendingFile,
            voiceNoteDraft.pendingDurationSec,
            targetStatus === 'active',
            setUploadPct
          );
          nextVnId = savedVn.voiceNoteId;
          nextVnMime = savedVn.mimeType;
          nextVnDur = savedVn.durationSec;
          nextVnUrl = '';
          nextVnPath = '';
        } else if (voiceNoteDraft.removeExisting) {
          nextVnId = '';
          nextVnMime = '';
          nextVnUrl = '';
          nextVnPath = '';
          nextVnDur = 0;
        }

        const fullPayload = {
          ...basePayload,
          voiceNoteId: nextVnId,
          voiceNoteMimeType: nextVnMime,
          voiceNoteUrl: nextVnUrl,
          voiceNoteStoragePath: nextVnPath,
          voiceNoteDurationSec: nextVnDur,
        };
        await updateLetter(editingLetter.letterId, editingLetter, fullPayload);
        if (oldVnIdToRemove && oldVnIdToRemove !== nextVnId) {
          await deleteVoiceNoteRecord(oldVnIdToRemove);
        }
        if (oldPathToRemove && oldPathToRemove !== nextVnPath) {
          await removeVoiceNoteObject(oldPathToRemove);
        }
        const updated: LetterRecord = { ...editingLetter, ...fullPayload };
        justSavedIdRef.current = updated.letterId;
        setVoiceNoteDraft({ pendingFile: null, pendingDurationSec: 0, removeExisting: false });
        setSavedNotice(updated);
        await onSaved(updated);
      } else {
        const created = await createLetter({
          ...basePayload,
          voiceNoteId: '',
          voiceNoteMimeType: '',
          voiceNoteUrl: '',
          voiceNoteStoragePath: '',
          voiceNoteDurationSec: 0,
        });
        let finalRecord = created;
        if (voiceNoteDraft.pendingFile) {
          const savedVn = await saveLetterVoiceNote(
            created.letterId,
            voiceNoteDraft.pendingFile,
            voiceNoteDraft.pendingDurationSec,
            targetStatus === 'active',
            setUploadPct
          );
          const vnPayload = {
            ...basePayload,
            voiceNoteId: savedVn.voiceNoteId,
            voiceNoteMimeType: savedVn.mimeType,
            voiceNoteUrl: '',
            voiceNoteStoragePath: '',
            voiceNoteDurationSec: savedVn.durationSec,
          };
          await updateLetter(created.letterId, created, vnPayload);
          finalRecord = { ...created, ...vnPayload };
        }
        justSavedIdRef.current = finalRecord.letterId;
        setVoiceNoteDraft({ pendingFile: null, pendingDurationSec: 0, removeExisting: false });
        setSavedNotice(finalRecord);
        await onSaved(finalRecord);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('10 MB') || msg.includes('Voice note') || msg.includes('kosong')) {
        setErrorMsg(msg);
      } else if (msg.includes('permission-denied') || msg.includes('Missing or insufficient')) {
        setErrorMsg(
          'Tidak bisa menyimpan voice note karena izin database belum diperbarui. Coba refresh dan simpan ulang.'
        );
      } else {
        setErrorMsg('Could not save this letter. Please check your connection and try again.');
      }
    } finally {
      setSaving(false);
      setUploadPct(0);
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
            className="text-xs text-[#AD3865] hover:text-[#4A0D25] inline-flex items-center gap-1 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to My Letters
          </button>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#4A0D25]">
            {editingLetter ? `Edit Letter for ${editingLetter.recipientName}` : 'Create Letter'}
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#FFC4DC] rounded-sm">
          <button
            type="button"
            onClick={() => setTab('write')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-[2px] inline-flex items-center gap-1.5 transition-colors ${
              tab === 'write'
                ? 'bg-[#FFFFFF] text-[#4A0D25] shadow-sm'
                : 'text-[#872249] hover:text-[#4A0D25]'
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
                ? 'bg-[#FFFFFF] text-[#4A0D25] shadow-sm'
                : 'text-[#872249] hover:text-[#4A0D25]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
        </div>
      </div>

      {savedNotice ? (
        <div className="bg-[#EEF4F0] border border-[#CFE0D4] rounded-[2px] px-5 py-4 space-y-3">
          <div className="space-y-1">
            <p className="text-sm text-[#4A0D25]">
              Letter for <strong>{savedNotice.recipientName}</strong> saved as{' '}
              <span className="capitalize font-medium">{savedNotice.status}</span>.
            </p>
            {savedNotice.voiceNoteId || savedNotice.voiceNoteUrl ? (
              <p className="text-xs font-medium text-[#3D6B52] inline-flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5" />
                Voice note tersimpan! Tombol &ldquo;Dengarkan Voicenote dari Rieke&rdquo; sudah aktif di link penerima.
              </p>
            ) : null}
          </div>
          {activeToken ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-[#3D6B52] bg-white/80 border border-[#CFE0D4] px-3 py-1.5 rounded-[2px] truncate max-w-full">
                {buildLetterShareUrl(activeToken)}
              </span>
              <button
                type="button"
                onClick={() => handleCopyLink(activeToken)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-[#CFE0D4] text-[#4A0D25] rounded-[2px] inline-flex items-center gap-1.5 hover:border-[#3D6B52]"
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
        <p className="text-sm text-[#C40E4D] bg-[#FFD6E6] border border-[#FF85B3] rounded-[2px] px-4 py-3">
          {errorMsg}
        </p>
      ) : null}

      {tab === 'preview' ? (
        <div className="py-4 space-y-6">
          {Boolean(
            pendingPreviewUrl ||
              (!voiceNoteDraft.removeExisting &&
                (savedNotice?.voiceNoteId ||
                  editingLetter?.voiceNoteId ||
                  savedNotice?.voiceNoteUrl ||
                  editingLetter?.voiceNoteUrl))
          ) ? (
            <div className="flex justify-center">
              <div
                role="tablist"
                aria-label="Preview format"
                className="inline-flex items-center gap-1 p-1 bg-[#FFC4DC] border border-[#FF8FB8] rounded-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'written'}
                  onClick={() => setPreviewMode('written')}
                  className={`px-4 py-2 text-xs font-medium rounded-[2px] inline-flex items-center gap-1.5 transition-colors ${
                    previewMode === 'written'
                      ? 'bg-[#FFFFFF] text-[#4A0D25] shadow-sm'
                      : 'text-[#872249] hover:text-[#4A0D25]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-[#F51B6E]" />
                  Versi Ketikan
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'voicenote'}
                  onClick={() => setPreviewMode('voicenote')}
                  className={`px-4 py-2 text-xs font-medium rounded-[2px] inline-flex items-center gap-1.5 transition-colors ${
                    previewMode === 'voicenote'
                      ? 'bg-[#F51B6E] text-white shadow-sm'
                      : 'text-[#872249] hover:text-[#4A0D25]'
                  }`}
                >
                  <Mic className={`w-3.5 h-3.5 ${previewMode === 'voicenote' ? 'text-white' : 'text-[#F51B6E]'}`} />
                  Versi Voicenote
                </button>
              </div>
            </div>
          ) : null}

          {previewMode === 'voicenote' &&
          Boolean(
            pendingPreviewUrl ||
              (!voiceNoteDraft.removeExisting &&
                (savedNotice?.voiceNoteId ||
                  editingLetter?.voiceNoteId ||
                  savedNotice?.voiceNoteUrl ||
                  editingLetter?.voiceNoteUrl))
          ) ? (
            <VoiceNoteCard
              letter={{
                recipientName: recipientName || 'Recipient Name',
                senderName: senderName || 'Rieke Devi',
                letterTitle,
                voiceNoteId: savedNotice?.voiceNoteId || editingLetter?.voiceNoteId,
                voiceNoteMimeType:
                  savedNotice?.voiceNoteMimeType || editingLetter?.voiceNoteMimeType,
                voiceNoteUrl: savedNotice?.voiceNoteUrl || editingLetter?.voiceNoteUrl,
                voiceNoteDurationSec:
                  savedNotice?.voiceNoteDurationSec || editingLetter?.voiceNoteDurationSec,
                createdAt: editingLetter?.createdAt ?? null,
                publishedAt: editingLetter?.publishedAt ?? null,
              }}
              previewBlobUrl={pendingPreviewUrl}
              previewDurationSec={
                voiceNoteDraft.pendingFile ? voiceNoteDraft.pendingDurationSec : undefined
              }
              previewMode
            />
          ) : (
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
          )}

          <GiftLetterCard
            giftEnabled={giftEnabled}
            giftType={giftType}
            giftUrl={giftUrl}
            giftMessage={giftMessage}
            previewMode
          />

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setDownloadOpen(true)}
              className="px-5 py-2.5 text-xs sm:text-sm font-medium bg-[#FFFFFF] border border-[#FF70A6] text-[#4A0D25] hover:border-[#F51B6E] hover:bg-[#FFD4E5]/60 rounded-sm inline-flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 text-[#F51B6E]" />
              Download 9:16 (PNG/JPG · 2K/4K)
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="ed-recipient"
                className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
              >
                Recipient Name <span className="text-[#F51B6E]">*</span>
              </label>
              <input
                id="ed-recipient"
                type="text"
                maxLength={LIMITS.recipientNameMax}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g., Sarah, Aulia, My Best Friend"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFE8F1]/60 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
              />
            </div>

            <div>
              <label
                htmlFor="ed-sender"
                className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
              >
                Sender Name
              </label>
              <input
                id="ed-sender"
                type="text"
                maxLength={LIMITS.senderNameMax}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFE8F1]/60 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] focus:outline-none focus:border-[#F51B6E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="ed-title"
                className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
              >
                Letter Title <span className="normal-case tracking-normal text-[#AD3865]">(optional)</span>
              </label>
              <input
                id="ed-title"
                type="text"
                maxLength={LIMITS.letterTitleMax}
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder="Starting 2027 with a few honest words."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFE8F1]/60 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
              />
            </div>

            <div>
              <label
                htmlFor="ed-greeting"
                className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
              >
                Greeting <span className="normal-case tracking-normal text-[#AD3865]">(optional)</span>
              </label>
              <input
                id="ed-greeting"
                type="text"
                maxLength={LIMITS.greetingMax}
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                placeholder={recipientName ? `Dear ${recipientName},` : 'Dear ...,'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFE8F1]/60 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5">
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
              className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
            >
              Closing Message <span className="normal-case tracking-normal text-[#AD3865]">(optional, appears above your signature)</span>
            </label>
            <textarea
              id="ed-closing"
              rows={2}
              maxLength={LIMITS.closingMessageMax}
              value={closingMessage}
              onChange={(e) => setClosingMessage(e.target.value)}
              placeholder="One last warm wish before signing off..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFE8F1]/60 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E] resize-y"
            />
          </div>

          {/* Soundtrack Selection */}
          <div className="pt-5 border-t border-[#FFADC9] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#4A0D25] flex items-center gap-2">
                  <Music className="w-4 h-4 text-[#F51B6E]" />
                  A Little Soundtrack for You
                </p>
                <p className="text-xs text-[#AD3865] mt-0.5">
                  Allow the recipient to manually play selected tracks while reading.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#4A0D25] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={musicEnabled}
                  onChange={(e) => setMusicEnabled(e.target.checked)}
                  className="accent-[#F51B6E] w-4 h-4"
                />
                Enable music
              </label>
            </div>

            {musicEnabled ? (
              tracks.length === 0 ? (
                <p className="text-xs text-[#AD3865] bg-[#FFE8F1] border border-[#FFADC9] rounded-[2px] px-4 py-3">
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
                            ? 'border-[#F51B6E] bg-[#FFD4E5]/60'
                            : 'border-[#FFADC9] hover:border-[#FF70A6]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTrack(track.musicId)}
                          className="mt-1 accent-[#F51B6E]"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#4A0D25] truncate">
                            {track.title}
                          </p>
                          <p className="text-xs text-[#AD3865] truncate">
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

          <FlowerDesignPicker
            value={flowerDesign}
            recipientName={recipientName}
            onChange={setFlowerDesign}
          />

          {/* Optional Gift Letter Section */}
          <div className="pt-5 border-t border-[#FFADC9] space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#4A0D25] flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#F51B6E]" />
                  Gift Letter <span className="text-xs font-normal text-[#AD3865]">(optional)</span>
                </p>
                <p className="text-xs text-[#AD3865] mt-0.5">
                  Attach a ShopeePay or DANA Kaget link. If turned off, nothing gift-related appears to the recipient.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#4A0D25] cursor-pointer select-none whitespace-nowrap shrink-0">
                <input
                  type="checkbox"
                  checked={giftEnabled}
                  onChange={(e) => setGiftEnabled(e.target.checked)}
                  className="accent-[#F51B6E] w-4 h-4"
                />
                Include gift
              </label>
            </div>

            {giftEnabled ? (
              <div className="bg-[#FFE8F1]/80 border border-[#FFADC9] rounded-[2px] p-4 sm:p-5 space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#872249] mb-2">
                    Gift Type
                  </p>
                  <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#FFC4DC] rounded-sm">
                    {([
                      ['shopeepay', 'ShopeePay'],
                      ['dana_kaget', 'DANA Kaget'],
                      ['other', 'Other Link'],
                    ] as const).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setGiftType(val)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-[2px] transition-colors ${
                          giftType === val
                            ? 'bg-[#FFFFFF] text-[#4A0D25] shadow-sm'
                            : 'text-[#872249] hover:text-[#4A0D25]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ed-gift-url"
                    className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
                  >
                    {giftType === 'shopeepay'
                      ? 'ShopeePay Link'
                      : giftType === 'dana_kaget'
                      ? 'DANA Kaget Link'
                      : 'Gift URL'}{' '}
                    <span className="text-[#F51B6E]">*</span>
                  </label>
                  <input
                    id="ed-gift-url"
                    type="url"
                    maxLength={LIMITS.giftUrlMax}
                    value={giftUrl}
                    onChange={(e) => setGiftUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ed-gift-msg"
                    className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
                  >
                    Short Gift Note{' '}
                    <span className="normal-case tracking-normal text-[#AD3865]">(optional)</span>
                  </label>
                  <input
                    id="ed-gift-msg"
                    type="text"
                    maxLength={LIMITS.giftMessageMax}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Semoga sedikit ini bisa bikin harimu makin manis ya!"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
                  />
                </div>
              </div>
            ) : null}
          </div>

          <VoiceNoteComposer
            existingVoiceNoteId={savedNotice?.voiceNoteId ?? editingLetter?.voiceNoteId}
            existingMimeType={savedNotice?.voiceNoteMimeType ?? editingLetter?.voiceNoteMimeType}
            existingUrl={savedNotice?.voiceNoteUrl ?? editingLetter?.voiceNoteUrl}
            existingDurationSec={
              savedNotice?.voiceNoteDurationSec ?? editingLetter?.voiceNoteDurationSec
            }
            draft={voiceNoteDraft}
            onChange={setVoiceNoteDraft}
          />

          {saving && uploadPct > 0 ? (
            <div className="space-y-1.5">
              <div className="h-2 bg-[#FFADC9] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#F51B6E] transition-all duration-200"
                  style={{ width: `${uploadPct}%` }}
                />
              </div>
              <p className="text-xs font-medium text-[#872249] tabular-nums">
                Menyimpan voice note... {uploadPct}% (jangan tutup halaman dulu yaa)
              </p>
            </div>
          ) : null}

          {/* Save / Publish Footer */}
          <div className="pt-6 border-t border-[#FFADC9] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#AD3865]">
              <span>
                Current status:{' '}
                <span className="capitalize font-medium text-[#4A0D25]">{status}</span>
              </span>

              {editingLetter ? (
                confirmDelete ? (
                  <span className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleDeleteCurrent()}
                      className="px-2.5 py-1 text-xs font-medium bg-[#C40E4D] text-white rounded-[2px] hover:bg-[#9E0B3E] disabled:opacity-50"
                    >
                      {deleting ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-xs text-[#872249] hover:text-[#4A0D25]"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 text-xs text-[#C40E4D] hover:underline"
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
                className="px-5 py-2.5 text-sm font-medium border border-[#FF8FB8] text-[#4A0D25] rounded-sm hover:border-[#F51B6E] transition-colors disabled:opacity-60"
              >
                Save Draft
              </button>
              {editingLetter?.status === 'active' ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('disabled')}
                  className="px-5 py-2.5 text-sm font-medium border border-[#FF8FB8] text-[#C40E4D] rounded-sm hover:border-[#C40E4D] transition-colors disabled:opacity-60"
                >
                  Disable Letter
                </button>
              ) : null}
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('active')}
                className="px-6 py-2.5 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors disabled:opacity-60 inline-flex items-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {editingLetter?.status === 'active' ? 'Save Changes' : 'Publish Letter'}
              </button>
            </div>
          </div>
        </div>
      )}

      {downloadOpen ? (
        <LetterDownloadModal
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
          brandName={settings.projectName}
          onClose={() => setDownloadOpen(false)}
        />
      ) : null}
    </div>
  );
}
