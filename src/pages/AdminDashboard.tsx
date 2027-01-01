import React from 'react';
import { signOut } from 'firebase/auth';
import {
  FileText,
  Globe,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Music,
  PenLine,
  Send,
  Settings,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  listAdminFeedback,
  listAdminLetters,
  listAllMusicAdmin,
} from '../lib/data';
import { AdminFeedbackPanel } from '../components/admin/AdminFeedbackPanel';
import { AdminLetterEditor } from '../components/admin/AdminLetterEditor';
import { AdminLettersList } from '../components/admin/AdminLettersList';
import { AdminLinkRecap } from '../components/admin/AdminLinkRecap';
import { AdminMusicLibrary } from '../components/admin/AdminMusicLibrary';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminSettings } from '../components/admin/AdminSettings';
import type {
  AdminSection,
  FeedbackRecord,
  LetterRecord,
  MusicTrackRecord,
  SiteSettings,
} from '../types';

interface AdminDashboardProps {
  settings: SiteSettings;
  onSettingsUpdated: (next: SiteSettings) => void;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS: { id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'letters', label: 'My Letters', icon: FileText },
  { id: 'recap', label: 'Sent Links Recap', icon: Send },
  { id: 'create', label: 'Create Letter', icon: PenLine },
  { id: 'feedback', label: 'Feedback', icon: MessageSquare },
  { id: 'public-feedback', label: 'Public Feedback', icon: Globe },
  { id: 'private-feedback', label: 'Private Feedback', icon: Lock },
  { id: 'music', label: 'Music Library', icon: Music },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminDashboard({
  settings,
  onSettingsUpdated,
  onNavigate,
}: AdminDashboardProps) {
  const [section, setSection] = React.useState<AdminSection>('overview');
  const [editingLetter, setEditingLetter] = React.useState<LetterRecord | null>(null);
  const [letters, setLetters] = React.useState<LetterRecord[]>([]);
  const [feedback, setFeedback] = React.useState<FeedbackRecord[]>([]);
  const [tracks, setTracks] = React.useState<MusicTrackRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const loadAll = React.useCallback(async () => {
    setErrorMsg('');
    try {
      const [l, f, m] = await Promise.all([
        listAdminLetters(),
        listAdminFeedback(),
        listAllMusicAdmin(),
      ]);
      setLetters(l);
      setFeedback(f);
      setTracks(m);
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (msg.toLowerCase().includes('quota')) {
        setErrorMsg('Daily Firestore usage quota reached. Please try again tomorrow.');
      } else {
        setErrorMsg('Could not load dashboard records. Verify Firestore security rules are deployed.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const goSection = (next: AdminSection) => {
    setSection(next);
    if (next !== 'create') {
      setEditingLetter(null);
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditLetter = (letter: LetterRecord) => {
    setEditingLetter(letter);
    setSection('create');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateNew = () => {
    setEditingLetter(null);
    setSection('create');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between py-6 px-4">
      <div className="space-y-6">
        <div className="px-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="font-serif text-xl font-medium text-[#4A0D25] hover:text-[#F51B6E] transition-colors text-left"
          >
            {settings.projectName}
          </button>
          <p className="text-xs text-[#AD3865] mt-0.5 truncate">
            {settings.adminDisplayName}
          </p>
        </div>

        <nav className="space-y-1" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  item.id === 'create' ? handleCreateNew() : goSection(item.id)
                }
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-[2px] transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FFD4E5] text-[#4A0D25] font-medium'
                    : 'text-[#872249] hover:bg-[#FFE2EE] hover:text-[#4A0D25]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#F51B6E]' : 'text-[#AD3865]'}`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-[#FFADC9] space-y-1">
        <button
          type="button"
          onClick={() => onNavigate('/words')}
          className="w-full text-left px-3 py-2 text-xs text-[#872249] hover:text-[#4A0D25] transition-colors"
        >
          View Words Left Behind
        </button>
        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#C40E4D] hover:bg-[#FFD6E6] rounded-[2px] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FFE8F1] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#FFADC9] bg-[#FFFFFF] sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#4A0D25]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-[#FFFFFF] h-full border-r border-[#FFADC9] overflow-y-auto">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-[#872249]"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact mobile bar */}
        <header className="lg:hidden h-14 px-4 border-b border-[#FFADC9] bg-[#FFFFFF] flex items-center justify-between sticky top-0 z-30">
          <button
            type="button"
            aria-label="Open admin menu"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 text-[#4A0D25]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif text-lg text-[#4A0D25] truncate">
            {settings.projectName}
          </span>
          <button
            type="button"
            onClick={handleCreateNew}
            className="text-xs font-medium text-[#F51B6E]"
          >
            New
          </button>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10">
          {errorMsg ? (
            <div className="mb-6 text-sm text-[#C40E4D] bg-[#FFD6E6] border border-[#FF85B3] rounded-[2px] px-4 py-3 flex items-center justify-between gap-3">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="text-xs font-medium underline shrink-0"
              >
                Retry
              </button>
            </div>
          ) : null}

          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-6 h-6 text-[#F51B6E] animate-spin mb-3" />
              <p className="text-sm text-[#AD3865]">Loading your archive...</p>
            </div>
          ) : section === 'overview' ? (
            <AdminOverview
              letters={letters}
              feedback={feedback}
              onNavigateSection={goSection}
              onEditLetter={handleEditLetter}
            />
          ) : section === 'letters' ? (
            <AdminLettersList
              letters={letters}
              brandName={settings.projectName}
              onRefresh={loadAll}
              onCreateNew={handleCreateNew}
              onEdit={handleEditLetter}
            />
          ) : section === 'recap' ? (
            <AdminLinkRecap
              letters={letters}
              feedback={feedback}
              onRefresh={loadAll}
              onEditLetter={handleEditLetter}
            />
          ) : section === 'create' ? (
            <AdminLetterEditor
              settings={settings}
              tracks={tracks}
              editingLetter={editingLetter}
              onSaved={async (saved) => {
                setEditingLetter(saved);
                await loadAll();
              }}
              onDeleted={async () => {
                await loadAll();
                goSection('letters');
              }}
              onCancel={() => goSection('letters')}
            />
          ) : section === 'feedback' ? (
            <AdminFeedbackPanel mode="all" feedback={feedback} onRefresh={loadAll} />
          ) : section === 'public-feedback' ? (
            <AdminFeedbackPanel mode="public" feedback={feedback} onRefresh={loadAll} />
          ) : section === 'private-feedback' ? (
            <AdminFeedbackPanel mode="private" feedback={feedback} onRefresh={loadAll} />
          ) : section === 'music' ? (
            <AdminMusicLibrary tracks={tracks} onRefresh={loadAll} />
          ) : (
            <AdminSettings
              settings={settings}
              onSettingsUpdated={onSettingsUpdated}
              onNavigate={onNavigate}
              onNavigateSection={goSection}
            />
          )}
        </main>
      </div>
    </div>
  );
}
