import React from 'react';
import { Menu, X } from 'lucide-react';
import { LetterEnvelopeLogo } from './LetterSealLogo';

interface TopNavProps {
  currentPath: string;
  brandTitle: string;
  isAdminAuthenticated: boolean;
  onNavigate: (path: string) => void;
}

export function TopNav({
  currentPath,
  brandTitle,
  isAdminAuthenticated,
  onNavigate,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems = [
    { label: 'Envelope', path: '/' },
    { label: 'Words Left Behind', path: '/words' },
  ];

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="w-full border-b border-[#FFADC9]/90 bg-[#FFE8F1]/95 backdrop-blur-sm sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark with Pink Fanta envelope logo */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="inline-flex items-center gap-2.5 font-serif text-xl sm:text-2xl font-medium tracking-tight text-[#4A0D25] whitespace-nowrap shrink-0 hover:text-[#F51B6E] transition-colors"
        >
          <LetterEnvelopeLogo size="xs" />
          <span>{brandTitle}</span>
        </a>

        {/* Zone 2: Clean single-line text links */}
        <nav className="hidden md:flex items-center gap-8 text-sm text-[#872249]">
          {navItems.map((item) => {
            const active =
              item.path === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLink(e, item.path)}
                className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                  active
                    ? 'text-[#4A0D25] border-b border-[#F51B6E]'
                    : 'hover:text-[#4A0D25]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="px-4 py-2 text-xs font-medium tracking-wide text-[#4A0D25] border border-[#FF70A6] rounded-sm hover:border-[#F51B6E] hover:text-[#F51B6E] transition-colors whitespace-nowrap shrink-0"
          >
            {isAdminAuthenticated ? 'Dashboard' : 'Admin'}
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 text-[#4A0D25] hover:text-[#F51B6E] transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="md:hidden border-t border-[#FFADC9] bg-[#FFFFFF] px-5 py-4 space-y-3">
          {navItems.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => handleLink(e, item.path)}
              className="block py-2 text-sm text-[#4A0D25] hover:text-[#F51B6E] transition-colors"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 border-t border-[#FFADC9]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('/admin');
              }}
              className="w-full py-2.5 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors"
            >
              {isAdminAuthenticated ? 'Open Dashboard' : 'Admin Sign In'}
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
