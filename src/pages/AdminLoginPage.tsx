import React from 'react';
import { signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { AUTHORIZED_ADMIN_EMAIL } from '../lib/constants';
import type { SiteSettings } from '../types';

interface AdminLoginPageProps {
  settings: SiteSettings;
  unauthorizedEmail?: string | null;
  onNavigate: (path: string) => void;
}

export function AdminLoginPage({
  settings,
  unauthorizedEmail,
  onNavigate,
}: AdminLoginPageProps) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState<'google' | 'password' | null>(null);
  const [errorMsg, setErrorMsg] = React.useState('');

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'letterfromriek2026.vercel.app';

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading('google');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Sign-in was canceled.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('The sign-in popup was blocked by your browser. Please allow popups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          `Domain "${currentHost}" is not yet authorized in Firebase Authentication. Add "${currentHost}" in Firebase Console → Authentication → Settings → Authorized domains, then try again.`
        );
      } else {
        setErrorMsg(
          code
            ? `Could not sign in with Google (${code}). Please try again.`
            : 'Could not sign in with Google. Please try again.'
        );
      }
    } finally {
      setLoading(null);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }
    setLoading('password');
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          `Domain "${currentHost}" is not yet authorized in Firebase Authentication. Add "${currentHost}" in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In above, or enable Email/Password under Authentication → Sign-in method.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setErrorMsg('Incorrect email or password.');
      } else {
        setErrorMsg(
          code
            ? `Could not sign in (${code}). Please verify your credentials and try again.`
            : 'Could not sign in. Please verify your credentials and try again.'
        );
      }
    } finally {
      setLoading(null);
    }
  };

  if (unauthorizedEmail) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#FFE8F1] flex items-center justify-center px-5 py-16">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] p-9 text-center">
          <div className="w-11 h-11 rounded-full bg-[#FFD6E6] text-[#C40E4D] flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl text-[#4A0D25] mb-3">
            Access Restricted
          </h1>
          <p className="text-sm leading-relaxed text-[#872249] mb-2">
            Signed in as <span className="font-medium text-[#4A0D25]">{unauthorizedEmail}</span>.
          </p>
          <p className="text-sm leading-relaxed text-[#872249] mb-8">
            This dashboard is private and reserved solely for the authorized administrator account ({AUTHORIZED_ADMIN_EMAIL}).
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="px-5 py-2.5 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors inline-flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 text-sm text-[#872249] border border-[#FF70A6] rounded-sm hover:text-[#4A0D25] transition-colors"
            >
              Back Home
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FFE8F1] flex items-center justify-center px-5 py-14">
      <div className="max-w-md w-full bg-[#FFFFFF] border border-[#FFADC9] rounded-[2px] px-7 py-10 sm:px-10 shadow-[0_20px_50px_-34px_rgba(245,27,110,0.22)]">
        <div className="text-center mb-8 pb-6 border-b border-[#FFADC9]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#AD3865] mb-3">
            {settings.projectName}
          </p>
          <h1 className="font-serif text-3xl text-[#4A0D25]">
            Admin Sign In
          </h1>
          <p className="text-xs text-[#AD3865] mt-2">
            Recipients do not need an account to read their letters.
          </p>
        </div>

        {errorMsg ? (
          <p className="mb-5 text-xs leading-relaxed text-[#C40E4D] bg-[#FFD6E6] border border-[#FF85B3] rounded-[2px] px-3.5 py-2.5 break-words">
            {errorMsg}
          </p>
        ) : null}

        {/* Google Sign-In (pre-configured by Firebase setup) */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading !== null}
          className="w-full py-3 px-4 text-sm font-medium bg-[#4A0D25] text-white rounded-sm hover:bg-[#6B1536] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2.5"
        >
          {loading === 'google' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : null}
          Continue with Google
        </button>

        <div className="my-6 flex items-center gap-3 text-xs text-[#AD3865]">
          <span className="h-px flex-1 bg-[#FFADC9]" />
          <span>or email and password</span>
          <span className="h-px flex-1 bg-[#FFADC9]" />
        </div>

        <form onSubmit={handleEmailSignIn} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
            >
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="RiekeDeviF@gmail.com"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFE8F1]/70 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs uppercase tracking-[0.14em] text-[#872249] mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFE8F1]/70 border border-[#FF8FB8] rounded-[2px] text-[#4A0D25] placeholder:text-[#D17097] focus:outline-none focus:border-[#F51B6E]"
            />
          </div>

          <button
            type="submit"
            disabled={loading !== null}
            className="w-full py-2.5 px-4 text-sm font-medium bg-[#F51B6E] text-white rounded-sm hover:bg-[#D1125C] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {loading === 'password' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Sign In with Email
          </button>
        </form>

        <p className="mt-6 text-[11px] leading-relaxed text-[#AD3865] text-center">
          Google Sign-In is ready immediately for your authorized account. To use email and password, enable the Email/Password provider in Firebase Console Authentication settings.
        </p>
      </div>
    </main>
  );
}
