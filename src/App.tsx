import React from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/TopNav';
import {
  DEFAULT_SITE_SETTINGS,
  isAuthorizedAdminEmail,
} from './lib/constants';
import { fetchSiteSettings } from './lib/data';
import { auth } from './lib/firebase';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { LandingPage } from './pages/LandingPage';
import { LetterPage } from './pages/LetterPage';
import { WordsLeftBehindPage } from './pages/WordsLeftBehindPage';
import type { AppRoute, SiteSettings } from './types';

function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin' || clean.startsWith('/admin/')) {
    return { page: 'admin' };
  }
  if (clean === '/words') {
    return { page: 'words' };
  }
  const letterMatch = clean.match(/^\/letter\/([^/]+)$/);
  if (letterMatch) {
    return { page: 'letter', token: decodeURIComponent(letterMatch[1]) };
  }
  return { page: 'landing' };
}

function AppContent() {
  const [pathname, setPathname] = React.useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [settings, setSettings] = React.useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [authReady, setAuthReady] = React.useState(false);
  const [user, setUser] = React.useState<User | null>(null);

  React.useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  React.useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await fetchSiteSettings();
      if (active) setSettings(loaded);
    })();
    return () => {
      active = false;
    };
  }, []);

  const navigate = React.useCallback((nextPath: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const route = React.useMemo(() => parseRoute(pathname), [pathname]);
  const isAdminAuthenticated = Boolean(
    user && isAuthorizedAdminEmail(user.email, user.emailVerified)
  );

  // Admin dashboard uses its own dedicated sidebar layout
  if (route.page === 'admin') {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#FDF2F4] flex flex-col items-center justify-center px-5">
          <Loader2 className="w-6 h-6 text-[#C95B7E] animate-spin mb-3" />
          <p className="font-serif italic text-lg text-[#7E4A5B]">Opening...</p>
        </div>
      );
    }

    if (isAdminAuthenticated) {
      return (
        <AdminDashboard
          settings={settings}
          onSettingsUpdated={setSettings}
          onNavigate={navigate}
        />
      );
    }

    return (
      <div className="min-h-screen bg-[#FDF2F4] flex flex-col">
        <TopNav
          currentPath={pathname}
          brandTitle={settings.projectName}
          isAdminAuthenticated={false}
          onNavigate={navigate}
        />
        <AdminLoginPage
          settings={settings}
          unauthorizedEmail={user ? user.email || 'unknown account' : null}
          onNavigate={navigate}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF2F4] flex flex-col">
      <TopNav
        currentPath={pathname}
        brandTitle={settings.projectName}
        isAdminAuthenticated={isAdminAuthenticated}
        onNavigate={navigate}
      />
      {route.page === 'letter' ? (
        <LetterPage
          token={route.token}
          settings={settings}
          onNavigate={navigate}
        />
      ) : route.page === 'words' ? (
        <WordsLeftBehindPage settings={settings} onNavigate={navigate} />
      ) : (
        <LandingPage settings={settings} onNavigate={navigate} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
