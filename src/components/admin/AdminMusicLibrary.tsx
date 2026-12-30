import React from 'react';
import {
  Check,
  Edit3,
  Loader2,
  Music,
  Pause,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import { ASSETS, LIMITS } from '../../lib/constants';
import { sanitizeExternalUrl } from '../../lib/crypto';
import {
  deleteMusicTrack,
  updateMusicTrack,
  uploadMusicTrack,
} from '../../lib/data';
import type { MusicTrackRecord } from '../../types';

interface AdminMusicLibraryProps {
  tracks: MusicTrackRecord[];
  onRefresh: () => Promise<void>;
}

function formatDuration(sec: number): string {
  if (!sec || !Number.isFinite(sec)) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function AdminMusicLibrary({ tracks, onRefresh }: AdminMusicLibraryProps) {
  const audioPreviewRef = React.useRef<HTMLAudioElement>(null);
  const [title, setTitle] = React.useState('');
  const [artist, setArtist] = React.useState('');
  const [audioFile, setAudioFile] = React.useState<File | null>(null);
  const [coverFile, setCoverFile] = React.useState<File | null>(null);
  const [isActive, setIsActive] = React.useState(true);
  const [uploading, setUploading] = React.useState(false);
  const [uploadPct, setUploadPct] = React.useState(0);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [successMsg, setSuccessMsg] = React.useState('');

  const [playingId, setPlayingId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState('');
  const [editArtist, setEditArtist] = React.useState('');
  const [editActive, setEditActive] = React.useState(true);
  const [editCoverFile, setEditCoverFile] = React.useState<File | null>(null);
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!title.trim() || !artist.trim()) {
      setErrorMsg('Please enter both a song title and artist name.');
      return;
    }
    if (!audioFile) {
      setErrorMsg('Please choose an audio file (MP3, WAV, M4A, or OGG).');
      return;
    }
    if (audioFile.size > LIMITS.audioMaxBytes) {
      setErrorMsg('Audio file must be 25 MB or smaller.');
      return;
    }
    if (coverFile && coverFile.size > LIMITS.coverMaxBytes) {
      setErrorMsg('Cover image must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    setUploadPct(0);
    try {
      await uploadMusicTrack({
        title,
        artist,
        audioFile,
        coverFile,
        isActive,
        onProgress: setUploadPct,
      });
      setTitle('');
      setArtist('');
      setAudioFile(null);
      setCoverFile(null);
      setIsActive(true);
      setSuccessMsg('Track uploaded and saved to your Music Library.');
      await onRefresh();
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.includes('storage/unauthorized') || msg.includes('permission')) {
        setErrorMsg(
          'Upload was blocked by Firebase Storage permissions. Ensure Firebase Storage is enabled and storage.rules are deployed.'
        );
      } else {
        setErrorMsg('Could not upload this track. Please verify Firebase Storage is enabled and try again.');
      }
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const togglePreview = (track: MusicTrackRecord) => {
    const el = audioPreviewRef.current;
    if (!el) return;
    if (playingId === track.musicId) {
      el.pause();
      setPlayingId(null);
      return;
    }
    const url = sanitizeExternalUrl(track.audioUrl);
    if (!url) return;
    el.src = url;
    el.play()
      .then(() => setPlayingId(track.musicId))
      .catch(() => setPlayingId(null));
  };

  const startEdit = (track: MusicTrackRecord) => {
    setEditingId(track.musicId);
    setEditTitle(track.title);
    setEditArtist(track.artist);
    setEditActive(track.isActive);
    setEditCoverFile(null);
  };

  const handleSaveEdit = async (track: MusicTrackRecord) => {
    if (!editTitle.trim() || !editArtist.trim()) return;
    setSavingEdit(true);
    setErrorMsg('');
    try {
      await updateMusicTrack(
        track.musicId,
        {
          title: editTitle,
          artist: editArtist,
          isActive: editActive,
          newCoverFile: editCoverFile,
        },
        track.coverStoragePath
      );
      setEditingId(null);
      await onRefresh();
    } catch {
      setErrorMsg('Could not save track changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleQuickToggle = async (track: MusicTrackRecord) => {
    try {
      await updateMusicTrack(track.musicId, {
        title: track.title,
        artist: track.artist,
        isActive: !track.isActive,
      });
      await onRefresh();
    } catch {
      setErrorMsg('Could not update track visibility.');
    }
  };

  const handleDelete = async (track: MusicTrackRecord) => {
    if (playingId === track.musicId) {
      audioPreviewRef.current?.pause();
      setPlayingId(null);
    }
    try {
      await deleteMusicTrack(track);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch {
      setErrorMsg('Could not delete this track.');
    }
  };

  return (
    <div className="space-y-8">
      <audio
        ref={audioPreviewRef}
        onEnded={() => setPlayingId(null)}
        onError={() => setPlayingId(null)}
      />

      <div>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#4A2230]">
          Music Library
        </h1>
        <p className="text-sm text-[#9E6678] mt-1">
          Upload original, licensed, or authorized audio files to assign to your letters.
        </p>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] p-6 sm:p-8 space-y-5"
      >
        <h2 className="font-serif text-2xl text-[#4A2230] pb-3 border-b border-[#F2C9D6]">
          Upload a Track
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="trk-title"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Song Title <span className="text-[#C95B7E]">*</span>
            </label>
            <input
              id="trk-title"
              type="text"
              maxLength={LIMITS.musicTitleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter song title"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] focus:outline-none focus:border-[#C95B7E]"
            />
          </div>

          <div>
            <label
              htmlFor="trk-artist"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Artist Name <span className="text-[#C95B7E]">*</span>
            </label>
            <input
              id="trk-artist"
              type="text"
              maxLength={LIMITS.musicArtistMax}
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Enter artist name"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] focus:outline-none focus:border-[#C95B7E]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="trk-audio"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Audio File <span className="text-[#C95B7E]">*</span>{' '}
              <span className="normal-case tracking-normal text-[#9E6678]">(MP3, WAV, M4A · max 25 MB)</span>
            </label>
            <input
              id="trk-audio"
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#7E4A5B] file:mr-3 file:py-2 file:px-4 file:rounded-[2px] file:border file:border-[#EAB8C7] file:text-xs file:font-medium file:bg-[#FDF2F4] file:text-[#4A2230] hover:file:border-[#C95B7E]"
            />
          </div>

          <div>
            <label
              htmlFor="trk-cover"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Cover Artwork{' '}
              <span className="normal-case tracking-normal text-[#9E6678]">(optional · max 5 MB)</span>
            </label>
            <input
              id="trk-cover"
              type="file"
              accept="image/*"
              onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#7E4A5B] file:mr-3 file:py-2 file:px-4 file:rounded-[2px] file:border file:border-[#EAB8C7] file:text-xs file:font-medium file:bg-[#FDF2F4] file:text-[#4A2230] hover:file:border-[#C95B7E]"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#4A2230] cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-[#C95B7E]"
          />
          Make this track active and available for recipients immediately
        </label>

        {uploading ? (
          <div className="space-y-1.5">
            <div className="h-1.5 bg-[#F2C9D6] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C95B7E] transition-all duration-200"
                style={{ width: `${uploadPct}%` }}
              />
            </div>
            <p className="text-xs text-[#9E6678] tabular-nums">Uploading... {uploadPct}%</p>
          </div>
        ) : null}

        {errorMsg ? (
          <p className="text-xs text-[#A83254] bg-[#FDE4EC] border border-[#F0B3C6] rounded-[2px] px-4 py-2.5">
            {errorMsg}
          </p>
        ) : null}

        {successMsg ? (
          <p className="text-xs text-[#3D6B52] bg-[#EEF4F0] border border-[#CFE0D4] rounded-[2px] px-4 py-2.5 inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            {successMsg}
          </p>
        ) : null}

        <div className="pt-2">
          <button
            type="submit"
            disabled={uploading}
            className="px-6 py-2.5 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors disabled:opacity-60 inline-flex items-center gap-2"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            Upload Track
          </button>
        </div>
      </form>

      {/* Track List */}
      <section className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px]">
        <div className="px-6 py-4 border-b border-[#F2C9D6] flex items-center justify-between">
          <h2 className="font-serif text-xl text-[#4A2230]">Uploaded Tracks</h2>
          <span className="text-xs text-[#9E6678] tabular-nums">
            {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
          </span>
        </div>

        {tracks.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Music className="w-6 h-6 text-[#E0A0B4] mx-auto mb-3" />
            <p className="font-serif text-2xl text-[#4A2230] mb-1">
              Your soundtrack library is empty
            </p>
            <p className="text-sm text-[#9E6678]">
              Upload your first song above to offer optional background music on any letter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F2C9D6]">
            {tracks.map((track) => {
              const coverSrc =
                sanitizeExternalUrl(track.coverUrl) || ASSETS.musicCoverDefault;
              const isEditing = editingId === track.musicId;

              return (
                <div key={track.musicId} className="p-5 sm:p-6">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Song title"
                          className="px-3 py-2 text-sm bg-[#FDF2F4] border border-[#EAB8C7] rounded-[2px] text-[#4A2230]"
                        />
                        <input
                          type="text"
                          value={editArtist}
                          onChange={(e) => setEditArtist(e.target.value)}
                          placeholder="Artist name"
                          className="px-3 py-2 text-sm bg-[#FDF2F4] border border-[#EAB8C7] rounded-[2px] text-[#4A2230]"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4">
                          <label className="inline-flex items-center gap-2 text-xs text-[#4A2230]">
                            <input
                              type="checkbox"
                              checked={editActive}
                              onChange={(e) => setEditActive(e.target.checked)}
                              className="accent-[#C95B7E]"
                            />
                            Active
                          </label>
                          <label className="text-xs text-[#7E4A5B] cursor-pointer">
                            Replace cover:{' '}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                setEditCoverFile(e.target.files?.[0] || null)
                              }
                              className="ml-1 text-[11px]"
                            />
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 text-xs text-[#7E4A5B] hover:text-[#4A2230]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => void handleSaveEdit(track)}
                            className="px-4 py-1.5 text-xs font-medium bg-[#C95B7E] text-white rounded-[2px] hover:bg-[#AE4768] disabled:opacity-50"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <button
                          type="button"
                          aria-label={
                            playingId === track.musicId ? 'Pause preview' : 'Preview track'
                          }
                          onClick={() => togglePreview(track)}
                          className="relative w-12 h-12 rounded-[2px] overflow-hidden border border-[#F2C9D6] shrink-0 group"
                        >
                          <img
                            src={coverSrc}
                            alt={`Cover for ${track.title}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-[#4A2230]/40 flex items-center justify-center text-white opacity-90 group-hover:opacity-100">
                            {playingId === track.musicId ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4 ml-0.5" />
                            )}
                          </span>
                        </button>

                        <div className="min-w-0">
                          <p className="font-serif text-xl text-[#4A2230] truncate leading-tight">
                            {track.title}
                          </p>
                          <p className="text-xs text-[#9E6678] truncate mt-0.5">
                            {track.artist}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatDuration(track.durationSec)}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span
                              className={
                                track.isActive ? 'text-[#3D6B52]' : 'text-[#A83254]'
                              }
                            >
                              {track.isActive ? 'Active' : 'Disabled'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleQuickToggle(track)}
                          className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#7E4A5B] hover:text-[#4A2230]"
                        >
                          {track.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(track)}
                          className="px-3 py-1.5 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#7E4A5B] hover:text-[#4A2230] inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        {confirmDeleteId === track.musicId ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDelete(track)}
                              className="px-2.5 py-1.5 text-xs font-medium bg-[#A83254] text-white rounded-[2px]"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-xs text-[#7E4A5B]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${track.title}`}
                            onClick={() => setConfirmDeleteId(track.musicId)}
                            className="p-1.5 text-[#9E6678] hover:text-[#A83254] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
