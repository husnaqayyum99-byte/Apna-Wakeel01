import { ArrowLeft, CheckCircle2, Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from './BrandLogo.tsx';
import type { PageRoute } from './Header.tsx';

interface AuthPageProps {
  mode: 'login' | 'forgot-password' | 'reset-password';
  onGoogleSignIn: () => Promise<void>;
  onNavigate: (route: PageRoute) => void;
}

export function AuthPages({ mode, onGoogleSignIn, onNavigate }: AuthPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setFormNotice(null);
    setBusy(true);
    try {
      await onGoogleSignIn();
    } catch {
      setFormNotice('Sign-in was cancelled or failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      setFormNotice(
        'This deployment uses Google Sign-In via Firebase Authentication. Please click "Continue with Google" above to access your saved workspace.',
      );
      return;
    }
    if (mode === 'forgot-password') {
      if (!email.trim()) {
        setFormNotice('Please enter your email address first.');
        return;
      }
      setFormNotice(
        'Password reset emails require the Email/Password sign-in provider to be enabled in Firebase Console. Right now, sign in securely using Google Sign-In.',
      );
      return;
    }
    if (mode === 'reset-password') {
      if (password.length < 8) {
        setFormNotice('Please enter a password of at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setFormNotice('Passwords do not match.');
        return;
      }
      setFormNotice(
        'Password updates apply to Email/Password accounts. In this deployment, your account is managed through Google Sign-In.',
      );
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-70px)] items-center justify-center bg-[#faf6ee] px-5 py-12 dark:bg-[#0c1611]">
      <div className="w-full max-w-md rounded-xl border border-[#e3dac8] bg-[#fffdf8] p-7 shadow-[0_14px_34px_-16px_rgba(15,38,27,0.18)] sm:p-8 dark:border-[#24362c] dark:bg-[#14211a]">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="h-16 w-16 border border-[#e3dac8] dark:border-[#2a3f33]" />
          <div className="mt-4 flex items-center gap-2.5">
            <span className="h-[1.5px] w-5 bg-[#b79662] dark:bg-[#c9a76a]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b79662] dark:text-[#c9a76a]">
              Apna Wakeel Account
            </span>
            <span className="h-[1.5px] w-5 bg-[#b79662] dark:bg-[#c9a76a]" />
          </div>

          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#1a2620] dark:text-[#f3efe6]">
            {mode === 'login' && 'Welcome back'}
            {mode === 'forgot-password' && 'Forgot password'}
            {mode === 'reset-password' && 'Reset password'}
          </h1>

          <p className="mt-1.5 text-sm text-[#536158] dark:text-[#9eb0a5]">
            {mode === 'login' && 'Sign in to access your saved conversations, documents, and action plans.'}
            {mode === 'forgot-password' && 'Enter your email address to request a recovery link.'}
            {mode === 'reset-password' && 'Choose a new strong password for your Apna Wakeel account.'}
          </p>
        </div>

        {/* Primary real Firebase Auth flow */}
        {mode === 'login' && (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-md bg-[#184230] px-4 text-sm font-semibold text-[#fffdf8] transition-colors hover:bg-[#133627] disabled:opacity-60 dark:bg-[#2b7a57] dark:hover:bg-[#328c64]"
            >
              <CheckCircle2 className="h-4 w-4 text-[#c9a76a]" />
              <span>{busy ? 'Signing in...' : 'Continue with Google'}</span>
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[#6e7d74] dark:text-[#86998d]">
              <span className="h-px flex-1 bg-[#e3dac8] dark:bg-[#24362c]" />
              <span>or</span>
              <span className="h-px flex-1 bg-[#e3dac8] dark:bg-[#24362c]" />
            </div>
          </>
        )}

        <form onSubmit={handleEmailFormSubmit} className="space-y-4">
          {mode !== 'reset-password' && (
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold text-[#1a2620] dark:text-[#e6ece8]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#6e7d74] dark:text-[#86998d]" />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-10 w-full rounded-md border border-[#d6ccb7] bg-[#faf6ee] pe-3 ps-9 text-sm text-[#1a2620] placeholder:text-[#78867d] focus:border-[#184230] focus:outline-none dark:border-[#2e4337] dark:bg-[#0c1611] dark:text-[#f3efe6] dark:focus:border-[#c9a76a]"
                />
              </div>
            </div>
          )}

          {(mode === 'login' || mode === 'reset-password') && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-[#1a2620] dark:text-[#e6ece8]"
                >
                  {mode === 'reset-password' ? 'New password' : 'Password'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('forgot-password')}
                    className="text-xs font-semibold text-[#184230] hover:underline dark:text-[#c9a76a]"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#6e7d74] dark:text-[#86998d]" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-md border border-[#d6ccb7] bg-[#faf6ee] pe-10 ps-9 text-sm text-[#1a2620] placeholder:text-[#78867d] focus:border-[#184230] focus:outline-none dark:border-[#2e4337] dark:bg-[#0c1611] dark:text-[#f3efe6] dark:focus:border-[#c9a76a]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute end-2.5 top-2.5 rounded p-0.5 text-[#6e7d74] hover:text-[#1a2620] dark:text-[#86998d] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'reset-password' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="mb-1.5 block text-xs font-semibold text-[#1a2620] dark:text-[#e6ece8]"
              >
                Confirm new password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-[#6e7d74] dark:text-[#86998d]" />
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-md border border-[#d6ccb7] bg-[#faf6ee] pe-3 ps-9 text-sm text-[#1a2620] placeholder:text-[#78867d] focus:border-[#184230] focus:outline-none dark:border-[#2e4337] dark:bg-[#0c1611] dark:text-[#f3efe6] dark:focus:border-[#c9a76a]"
                />
              </div>
            </div>
          )}

          {formNotice && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#dfd5c1] border-l-[3px] border-l-[#b79662] bg-[#faf6ee] p-3 text-xs leading-relaxed text-[#33423a] dark:border-[#24362c] dark:border-l-[#c9a76a] dark:bg-[#0c1611] dark:text-[#dce5df]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b79662] dark:text-[#c9a76a]" />
              <span>{formNotice}</span>
            </div>
          )}

          <button
            type="submit"
            className="h-10 w-full rounded-md border border-[#d6ccb7] bg-[#f4efe3] text-sm font-semibold text-[#1a2620] transition-colors hover:bg-[#e8e0cf] dark:border-[#2e4337] dark:bg-[#1f3228] dark:text-[#f3efe6] dark:hover:bg-[#274033]"
          >
            {mode === 'login' && 'Log in with email'}
            {mode === 'forgot-password' && 'Send reset instructions'}
            {mode === 'reset-password' && 'Update password'}
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#e3dac8] pt-4 text-xs dark:border-[#24362c]">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('public-analysis')}
                className="font-semibold text-[#184230] hover:underline dark:text-[#c9a76a]"
              >
                Explore without an account
              </button>
              <button
                type="button"
                onClick={() => onNavigate('reset-password')}
                className="text-[#536158] hover:text-[#1a2620] dark:text-[#9eb0a5] dark:hover:text-white"
              >
                Reset password
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="inline-flex items-center gap-1.5 font-semibold text-[#184230] hover:underline dark:text-[#c9a76a]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to log in</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
