import React from 'react';
import { Check, ExternalLink, Loader2 } from 'lucide-react';
import {
  FAREWELL_LINE,
  LIMITS,
  SIGNATURE_CLOSING,
  SIGNATURE_NAME,
  SIGNATURE_POSTSCRIPT,
} from '../../lib/constants';
import { saveSiteSettings } from '../../lib/data';
import type { AdminSection, SiteSettings } from '../../types';

interface AdminSettingsProps {
  settings: SiteSettings;
  onSettingsUpdated: (next: SiteSettings) => void;
  onNavigate: (path: string) => void;
  onNavigateSection: (section: AdminSection) => void;
}

export function AdminSettings({
  settings,
  onSettingsUpdated,
  onNavigate,
  onNavigateSection,
}: AdminSettingsProps) {
  const [projectName, setProjectName] = React.useState(settings.projectName);
  const [websiteTitle, setWebsiteTitle] = React.useState(settings.websiteTitle);
  const [websiteSubtitle, setWebsiteSubtitle] = React.useState(settings.websiteSubtitle);
  const [adminDisplayName, setAdminDisplayName] = React.useState(settings.adminDisplayName);
  const [defaultSenderName, setDefaultSenderName] = React.useState(
    settings.defaultSenderName
  );
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    setProjectName(settings.projectName);
    setWebsiteTitle(settings.websiteTitle);
    setWebsiteSubtitle(settings.websiteSubtitle);
    setAdminDisplayName(settings.adminDisplayName);
    setDefaultSenderName(settings.defaultSenderName);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setErrorMsg('');
    try {
      const next = {
        projectName: projectName.trim() || 'Dear 2026 by Rieke',
        websiteTitle: websiteTitle.trim() || 'FROM RIEKE, TO YOU.',
        websiteSubtitle: websiteSubtitle.trim() || 'A little letter before 2027 begins.',
        adminDisplayName: adminDisplayName.trim() || 'Rieke Devi',
        defaultSenderName: defaultSenderName.trim() || 'Rieke Devi',
        autoApprovePublicFeedback: false,
      };
      await saveSiteSettings(next);
      onSettingsUpdated(next);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } catch {
      setErrorMsg('Could not save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#4A2230]">
          Settings
        </h1>
        <p className="text-sm text-[#9E6678] mt-1">
          Configure branding defaults and preview your public stationery site.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="st-project"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Project Name
            </label>
            <input
              id="st-project"
              type="text"
              maxLength={LIMITS.projectNameMax}
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] focus:outline-none focus:border-[#C95B7E]"
            />
          </div>

          <div>
            <label
              htmlFor="st-admin-name"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Admin Display Name
            </label>
            <input
              id="st-admin-name"
              type="text"
              maxLength={LIMITS.recipientNameMax}
              value={adminDisplayName}
              onChange={(e) => setAdminDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] focus:outline-none focus:border-[#C95B7E]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="st-title"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Website Title
            </label>
            <input
              id="st-title"
              type="text"
              maxLength={LIMITS.websiteTitleMax}
              value={websiteTitle}
              onChange={(e) => setWebsiteTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] focus:outline-none focus:border-[#C95B7E]"
            />
          </div>

          <div>
            <label
              htmlFor="st-sender"
              className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
            >
              Default Sender Name
            </label>
            <input
              id="st-sender"
              type="text"
              maxLength={LIMITS.senderNameMax}
              value={defaultSenderName}
              onChange={(e) => setDefaultSenderName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] focus:outline-none focus:border-[#C95B7E]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="st-subtitle"
            className="block text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-1.5"
          >
            Website Subtitle
          </label>
          <input
            id="st-subtitle"
            type="text"
            maxLength={LIMITS.websiteSubtitleMax}
            value={websiteSubtitle}
            onChange={(e) => setWebsiteSubtitle(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#FDF2F4]/60 border border-[#EAB8C7] rounded-[2px] text-[#4A2230] focus:outline-none focus:border-[#C95B7E]"
          />
        </div>

        <div className="pt-4 border-t border-[#F2C9D6]">
          <p className="text-xs uppercase tracking-[0.14em] text-[#7E4A5B] mb-2">
            Fixed Closing Signature
          </p>
          <div className="bg-[#FDF2F4] border border-[#F2C9D6] rounded-[2px] px-5 py-4 font-hand text-[#4A2230]">
            <p className="text-xl">{SIGNATURE_CLOSING}</p>
            <p className="text-3xl">{SIGNATURE_NAME}</p>
            <p className="text-lg text-[#C95B7E]">{SIGNATURE_POSTSCRIPT}</p>
            <p className="font-serif italic text-sm text-[#7E4A5B] mt-2">{FAREWELL_LINE}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#F2C9D6] text-xs text-[#7E4A5B]">
          Public feedback moderation is always enabled: new public submissions remain pending until you approve them inside Public Feedback.
        </div>

        {errorMsg ? (
          <p className="text-xs text-[#A83254] bg-[#FDE4EC] border border-[#F0B3C6] rounded-[2px] px-4 py-2.5">
            {errorMsg}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors disabled:opacity-60 inline-flex items-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Save Settings
          </button>
          {saved ? (
            <span className="text-xs text-[#3D6B52] inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              Settings saved
            </span>
          ) : null}
        </div>
      </form>

      {/* Quick management shortcuts */}
      <section className="bg-[#FFF7F9] border border-[#F2C9D6] rounded-[2px] p-6 sm:p-8 space-y-4">
        <h2 className="font-serif text-xl text-[#4A2230]">Quick Links & Previews</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-4 py-2 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#4A2230] hover:border-[#C95B7E] inline-flex items-center gap-1.5"
          >
            Public Envelope
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/words')}
            className="px-4 py-2 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#4A2230] hover:border-[#C95B7E] inline-flex items-center gap-1.5"
          >
            Words Left Behind
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('letters')}
            className="px-4 py-2 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#7E4A5B] hover:text-[#4A2230]"
          >
            Manage Letters
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('music')}
            className="px-4 py-2 text-xs font-medium border border-[#EAB8C7] rounded-[2px] text-[#7E4A5B] hover:text-[#4A2230]"
          >
            Manage Music Library
          </button>
        </div>
      </section>
    </div>
  );
}
