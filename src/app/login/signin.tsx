'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';

// 'waitlist'      — name / email / reason form
// 'create-account'— email pre-filled, just needs password (approved users)
// 'submitted'     — confirmation after waitlist submission
// 'signin'        — existing login form
type AuthMode = 'signin' | 'waitlist' | 'create-account' | 'submitted';

async function getRedirectPath(userId: string): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.from('profiles').select('id').eq('id', userId).single();
  return data ? '/dashboard' : '/onboarding';
}

const inputBase =
  'w-full bg-transparent border-b border-black/20 dark:border-white/20 focus:border-[#8d0b0b] px-0 py-2.5 text-black dark:text-white text-sm outline-none transition-colors duration-200 placeholder-black/25 dark:placeholder-white/20';

const labelBase =
  'text-black/60 dark:text-white/70 text-xs font-semibold tracking-[0.18em] uppercase block mb-2';

export default function Login() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const [mode, setMode] = useState<AuthMode>(
    searchParams.get('mode') === 'signup' ? 'waitlist' : 'signin'
  );

  // shared
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(
    searchParams.get('error') === 'auth_callback_error'
      ? 'Sign-in failed. Please try again.'
      : ''
  );
  const [loading, setLoading] = useState(false);

  // waitlist-only
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!authLoading && user) {
      setLoading(true);
      getRedirectPath(user.id)
        .then((path) => router.push(path))
        .catch(() => router.push('/onboarding'));
    }
  }, [authLoading, user, router]);

  function goToSignIn() {
    setMode('signin');
    setError('');
  }

  function goToWaitlist() {
    setMode('waitlist');
    setError('');
  }

  // ── Sign in ────────────────────────────────────────────────────────────────

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const supabase = createClient();
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (err: unknown) {
      setError(formatError(err instanceof Error ? err.message : 'Something went wrong.'));
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setError(formatError(error.message));
      setLoading(false);
    }
  };

  // ── Waitlist submit ────────────────────────────────────────────────────────

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, reason }),
      });

      const body = await res.json();

      if (res.status === 409 && body.error?.includes('already been approved')) {
        // Approved user — let them create their account
        setMode('create-account');
        setLoading(false);
        return;
      }

      if (res.status === 409) {
        // Already on the waitlist (pending or rejected)
        setError("You're already on the list — we'll reach out when you're approved.");
        setLoading(false);
        return;
      }

      if (!res.ok) {
        const msg = body.issues?.[0]?.message ?? body.error ?? 'Something went wrong.';
        setError(msg);
        setLoading(false);
        return;
      }

      setMode('submitted');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Create account (approved users) ───────────────────────────────────────

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const supabase = createClient();
    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
    } catch (err: unknown) {
      setError(formatError(err instanceof Error ? err.message : 'Something went wrong.'));
      setLoading(false);
    } finally {
      setLoading(false);
    }
  };

  // ── Heading copy ───────────────────────────────────────────────────────────

  const heading: Record<AuthMode, React.ReactNode> = {
    signin: <>WELCOME<br /><span className="text-[#8d0b0b]">BACK.</span></>,
    waitlist: <>JOIN<br /><span className="text-[#8d0b0b]">TVARA.</span></>,
    'create-account': <>CREATE<br /><span className="text-[#8d0b0b]">ACCOUNT.</span></>,
    submitted: <>YOU&apos;RE<br /><span className="text-[#8d0b0b]">ON THE LIST.</span></>,
  };

  const subheading: Record<AuthMode, string> = {
    signin: 'Pick up where you left off.',
    waitlist: 'Request access — we review every application.',
    'create-account': 'Your access has been approved. Set your password to finish.',
    submitted: "We'll review your application and be in touch.",
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#181510] transition-colors duration-300 flex flex-col">

      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-6">
        <Link href="/">
          <img src="/logo.png" alt="Tvara" className="h-10 w-auto dark:bg-white/90 dark:rounded-sm dark:px-2 dark:py-1" />
        </Link>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          {mode === 'signin' ? (
            <button
              onClick={goToWaitlist}
              className="text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white text-sm font-medium tracking-wide transition-colors"
            >
              Request access
            </button>
          ) : (
            <button
              onClick={goToSignIn}
              className="text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white text-sm font-medium tracking-wide transition-colors"
            >
              Sign in
            </button>
          )}
        </div>
      </nav>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center px-8 py-12">
        <div className="w-full max-w-md">

          {/* Heading */}
          <div className="mb-12">
            <h1 className="font-display text-black dark:text-white text-[clamp(48px,8vw,80px)] leading-none uppercase tracking-tight mb-3">
              {heading[mode]}
            </h1>
            <p className="text-black/50 dark:text-white/50 text-sm font-medium tracking-wide">
              {subheading[mode]}
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-8 px-5 py-3 border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-sm tracking-wide">
              {error}
            </div>
          )}

          {/* ── Sign in form ── */}
          {mode === 'signin' && (
            <>
              <form onSubmit={handleSignIn} className="space-y-8">
                <div>
                  <label className={labelBase}>Email</label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(''); }}
                    className={inputBase}
                  />
                </div>

                <div>
                  <label className={labelBase}>Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(''); }}
                      className={`${inputBase} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-0 top-1/2 -translate-y-1/2 text-xs text-black/30 dark:text-white/30 hover:text-black dark:hover:text-white transition-colors tracking-wide uppercase"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#8d0b0b] hover:bg-[#6b0808] disabled:opacity-40 text-white font-display text-2xl tracking-widest uppercase py-5 transition-colors duration-200"
                  >
                    {loading ? 'PLEASE WAIT…' : 'SIGN IN'}
                  </button>
                </div>
              </form>

              <div className="flex items-center gap-4 my-8">
                <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
                <span className="text-black/30 dark:text-white/30 text-xs font-semibold tracking-[0.2em] uppercase">or</span>
                <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
              </div>

              <button
                onClick={handleGoogle}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 border border-black/15 dark:border-white/15 hover:border-black/30 dark:hover:border-white/30 text-black dark:text-white text-sm font-medium tracking-wide py-3.5 transition-colors duration-200 disabled:opacity-40"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <p className="mt-8 text-center text-sm text-black/40 dark:text-white/40">
                Don&apos;t have an account?{' '}
                <button
                  onClick={goToWaitlist}
                  className="text-[#8d0b0b] hover:text-[#6b0808] font-semibold transition-colors"
                >
                  Request access
                </button>
              </p>
            </>
          )}

          {/* ── Waitlist form ── */}
          {mode === 'waitlist' && (
            <>
              <form onSubmit={handleWaitlistSubmit} className="space-y-8">
                <div>
                  <label className={labelBase}>Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => { setName(e.target.value); setError(''); }}
                    className={inputBase}
                  />
                </div>

                <div>
                  <label className={labelBase}>Email</label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(''); }}
                    className={inputBase}
                  />
                </div>

                <div>
                  <label className={labelBase}>
                    Why do you want to join?
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Tell us about your running goals…"
                    value={reason}
                    onChange={(e) => { setReason(e.target.value); setError(''); }}
                    className={`${inputBase} resize-none`}
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#8d0b0b] hover:bg-[#6b0808] disabled:opacity-40 text-white font-display text-2xl tracking-widest uppercase py-5 transition-colors duration-200"
                  >
                    {loading ? 'SUBMITTING…' : 'REQUEST ACCESS'}
                  </button>
                </div>
              </form>

              <p className="mt-8 text-center text-sm text-black/40 dark:text-white/40">
                Already have an account?{' '}
                <button
                  onClick={goToSignIn}
                  className="text-[#8d0b0b] hover:text-[#6b0808] font-semibold transition-colors"
                >
                  Sign in
                </button>
              </p>
            </>
          )}

          {/* ── Create account (approved) ── */}
          {mode === 'create-account' && (
            <>
              <form onSubmit={handleCreateAccount} className="space-y-8">
                <div>
                  <label className={labelBase}>Email</label>
                  <input
                    type="email"
                    value={email}
                    disabled
                    className={`${inputBase} opacity-40 cursor-not-allowed`}
                  />
                </div>

                <div>
                  <label className={labelBase}>Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Choose a password"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(''); }}
                      className={`${inputBase} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-0 top-1/2 -translate-y-1/2 text-xs text-black/30 dark:text-white/30 hover:text-black dark:hover:text-white transition-colors tracking-wide uppercase"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#8d0b0b] hover:bg-[#6b0808] disabled:opacity-40 text-white font-display text-2xl tracking-widest uppercase py-5 transition-colors duration-200"
                  >
                    {loading ? 'CREATING…' : 'CREATE ACCOUNT'}
                  </button>
                </div>
              </form>

              <p className="mt-8 text-center text-sm text-black/40 dark:text-white/40">
                Wrong email?{' '}
                <button
                  onClick={goToWaitlist}
                  className="text-[#8d0b0b] hover:text-[#6b0808] font-semibold transition-colors"
                >
                  Go back
                </button>
              </p>
            </>
          )}

          {/* ── Submitted confirmation ── */}
          {mode === 'submitted' && (
            <div className="space-y-6">
              <div className="border border-black/10 dark:border-white/10 px-6 py-8 space-y-3">
                <p className="text-black/60 dark:text-white/60 text-sm leading-relaxed tracking-wide">
                  Thanks, <span className="text-black dark:text-white font-semibold">{name}</span>. We received your request and will review it shortly.
                </p>
                <p className="text-black/40 dark:text-white/40 text-xs tracking-wide">
                  We&apos;ll reach out to <span className="text-black/60 dark:text-white/60">{email}</span> when you&apos;re approved.
                </p>
              </div>

              <p className="text-center text-sm text-black/40 dark:text-white/40">
                Already approved?{' '}
                <button
                  onClick={goToSignIn}
                  className="text-[#8d0b0b] hover:text-[#6b0808] font-semibold transition-colors"
                >
                  Sign in
                </button>
              </p>
            </div>
          )}

        </div>
      </div>

      <footer className="text-center text-xs text-black/20 dark:text-white/20 py-6 tracking-widest uppercase">
        © {new Date().getFullYear()} Tvara
      </footer>
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
      <path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  );
}

// ─── Error formatting ─────────────────────────────────────────────────────────

function formatError(message: string): string {
  if (message.includes('Invalid login credentials') || message.includes('invalid_credentials'))
    return 'Invalid email or password.';
  if (message.includes('User already registered') || message.includes('already been registered'))
    return 'An account with this email already exists. Try signing in.';
  if (message.includes('Password should be at least'))
    return 'Password must be at least 6 characters.';
  if (message.includes('Unable to validate email address') || message.includes('invalid email'))
    return 'Please enter a valid email address.';
  console.error('Unhandled Supabase auth error:', message);
  return 'Something went wrong. Please try again.';
}
