'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';

async function getRedirectPath(userId: string): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.from('profiles').select('id').eq('id', userId).single();
  return data ? '/dashboard' : '/onboarding';
}

const inputBase =
  'w-full bg-transparent border-b border-black/20 dark:border-white/20 focus:border-[#2200CC] px-0 py-2.5 text-black dark:text-white text-sm outline-none transition-colors duration-200 placeholder-black/25 dark:placeholder-white/20';

export default function Login() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'signin'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      setLoading(true);
      getRedirectPath(user.id)
        .then((path) => router.push(path))
        .catch(() => router.push('/onboarding'));
    }
  }, [authLoading, user, router]);

  function switchMode(next: 'signin' | 'signup') {
    setMode(next);
    setError('');
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const supabase = createClient();
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setError(formatError(message));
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

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300 flex flex-col">

      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-6">
        <Link href="/" className="text-black dark:text-white text-xl font-bold tracking-widest uppercase">
          PaceWise
        </Link>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          <button
            onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
            className="text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white text-sm font-medium tracking-wide transition-colors"
          >
            {mode === 'signin' ? 'Sign up' : 'Sign in'}
          </button>
        </div>
      </nav>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center px-8 py-12">
        <div className="w-full max-w-md">

          {/* Heading */}
          <div className="mb-12">
            <h1 className="font-display text-black dark:text-white text-[clamp(48px,8vw,80px)] leading-none uppercase tracking-tight mb-3">
              {mode === 'signin' ? (
                <>WELCOME<br /><span className="text-[#2200CC]">BACK.</span></>
              ) : (
                <>JOIN<br /><span className="text-[#2200CC]">PACEWISE.</span></>
              )}
            </h1>
            <p className="text-black/50 dark:text-white/50 text-sm font-medium tracking-wide">
              {mode === 'signin'
                ? 'Pick up where you left off.'
                : "We'll build your plan from scratch."}
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-8 px-5 py-3 border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-sm tracking-wide">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-8">
            <div>
              <label className="text-black/60 dark:text-white/70 text-xs font-semibold tracking-[0.18em] uppercase block mb-2">
                Email
              </label>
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
              <label className="text-black/60 dark:text-white/70 text-xs font-semibold tracking-[0.18em] uppercase block mb-2">
                Password
              </label>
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
                className="w-full bg-[#2200CC] hover:bg-[#1a00aa] disabled:opacity-40 text-white font-display text-2xl tracking-widest uppercase py-5 transition-colors duration-200"
              >
                {loading ? 'PLEASE WAIT…' : mode === 'signin' ? 'SIGN IN' : 'CREATE ACCOUNT'}
              </button>
            </div>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-4 my-8">
            <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
            <span className="text-black/30 dark:text-white/30 text-xs font-semibold tracking-[0.2em] uppercase">
              or
            </span>
            <div className="flex-1 h-px bg-black/10 dark:bg-white/10" />
          </div>

          {/* Google */}
          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 border border-black/15 dark:border-white/15 hover:border-black/30 dark:hover:border-white/30 text-black dark:text-white text-sm font-medium tracking-wide py-3.5 transition-colors duration-200 disabled:opacity-40"
          >
            <GoogleIcon />
            Continue with Google
          </button>

          {/* Mode switch */}
          <p className="mt-8 text-center text-sm text-black/40 dark:text-white/40">
            {mode === 'signin' ? (
              <>
                Don&apos;t have an account?{' '}
                <button
                  onClick={() => switchMode('signup')}
                  className="text-[#2200CC] hover:text-[#1a00aa] font-semibold transition-colors"
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  onClick={() => switchMode('signin')}
                  className="text-[#2200CC] hover:text-[#1a00aa] font-semibold transition-colors"
                >
                  Sign in
                </button>
              </>
            )}
          </p>

        </div>
      </div>

      <footer className="text-center text-xs text-black/20 dark:text-white/20 py-6 tracking-widest uppercase">
        © {new Date().getFullYear()} PaceWise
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
    return 'An account with this email already exists.';
  if (message.includes('Password should be at least'))
    return 'Password must be at least 6 characters.';
  if (message.includes('Unable to validate email address') || message.includes('invalid email'))
    return 'Please enter a valid email address.';
  console.error('Unhandled Supabase auth error:', message);
  return 'Something went wrong. Please try again.';
}
