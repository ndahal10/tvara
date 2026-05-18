'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';

async function getRedirectPath(userId: string): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.from('profiles').select('id').eq('id', userId).single();
  return data ? '/dashboard' : '/onboarding';
}

export default function Login() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 md:px-10 py-5">
        <Link href="/" className="text-xl font-bold text-black dark:text-white tracking-tight">
          PaceWise
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); }}
            className="text-sm text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white transition-colors"
          >
            {mode === 'signin' ? 'Sign up' : 'Sign in'}
          </button>
        </div>
      </nav>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center px-4 py-10 relative overflow-hidden">

        {/* Left decoration */}
        <div className="hidden lg:block absolute left-8 top-1/2 -translate-y-1/2 opacity-60 dark:opacity-30">
          <TrackDecoration />
        </div>

        {/* Right decoration */}
        <div className="hidden lg:block absolute right-8 top-1/2 -translate-y-1/2 opacity-60 dark:opacity-30">
          <RunnerDecoration />
        </div>

        {/* Card */}
        <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-xl dark:shadow-gray-900/50 px-8 py-10 relative z-10">

          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-black dark:text-white mb-2">
              {mode === 'signin' ? 'Welcome back.' : 'Create your account.'}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {mode === 'signin'
                ? 'Enter your details to continue training.'
                : 'Start training smarter today.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              placeholder="Enter email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl text-sm placeholder-gray-400 dark:placeholder-gray-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl text-sm placeholder-gray-400 dark:placeholder-gray-500 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all pr-16"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50 text-sm tracking-wide"
            >
              {loading ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-gray-200 dark:bg-gray-600" />
            <span className="text-xs text-gray-400 uppercase tracking-wider">or continue with</span>
            <div className="flex-1 h-px bg-gray-200 dark:bg-gray-600" />
          </div>

          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-black dark:bg-gray-700 hover:bg-gray-900 dark:hover:bg-gray-600 text-white text-sm font-medium py-3 rounded-xl transition-colors disabled:opacity-50"
          >
            <GoogleIcon />
            Google
          </button>

          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
            {mode === 'signin' ? (
              <>
                Don&apos;t have an account?{' '}
                <button onClick={() => { setMode('signup'); setError(''); }} className="text-blue-600 hover:text-blue-700 font-semibold">
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button onClick={() => { setMode('signin'); setError(''); }} className="text-blue-600 hover:text-blue-700 font-semibold">
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </div>

      <footer className="text-center text-xs text-gray-400 py-5">
        © {new Date().getFullYear()} PaceWise. Train smart, run better.
      </footer>
    </div>
  );
}

// ─── Decorations ──────────────────────────────────────────────────────────────

function TrackDecoration() {
  return (
    <svg width="220" height="320" viewBox="0 0 220 320" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M180 20 Q20 80 40 160 Q60 240 180 300" stroke="#2563EB" strokeWidth="2" strokeDasharray="8 6" fill="none" opacity="0.4"/>
      <path d="M200 20 Q40 80 60 160 Q80 240 200 300" stroke="#2563EB" strokeWidth="2" strokeDasharray="8 6" fill="none" opacity="0.25"/>
      <path d="M160 20 Q0 80 20 160 Q40 240 160 300" stroke="#2563EB" strokeWidth="2" strokeDasharray="8 6" fill="none" opacity="0.15"/>
      <circle cx="60" cy="60" r="5" fill="#2563EB" opacity="0.3"/>
      <circle cx="30" cy="150" r="8" fill="#2563EB" opacity="0.15"/>
      <circle cx="80" cy="260" r="5" fill="#2563EB" opacity="0.3"/>
      <circle cx="150" cy="180" r="4" fill="#93C5FD" opacity="0.5"/>
      <circle cx="110" cy="100" r="3" fill="#93C5FD" opacity="0.4"/>
    </svg>
  );
}

function RunnerDecoration() {
  return (
    <svg width="220" height="320" viewBox="0 0 220 320" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="130" cy="80" r="18" stroke="#111827" strokeWidth="2.5" fill="none" className="dark:stroke-gray-300"/>
      <path d="M130 98 L118 155" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" className="dark:stroke-gray-300"/>
      <path d="M124 115 L95 100" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" className="dark:stroke-gray-300"/>
      <path d="M118 118 L148 108" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" className="dark:stroke-gray-300"/>
      <path d="M118 155 L100 195 L88 220" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-gray-300"/>
      <path d="M118 155 L135 200 L155 218" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-gray-300"/>
      <path d="M50 130 L78 130" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" opacity="0.5"/>
      <path d="M38 148 L72 148" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" opacity="0.35"/>
      <path d="M54 166 L80 166" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" opacity="0.25"/>
      <circle cx="170" cy="60" r="5" fill="#2563EB" opacity="0.3"/>
      <circle cx="185" cy="200" r="8" fill="#2563EB" opacity="0.15"/>
      <circle cx="60" cy="270" r="5" fill="#2563EB" opacity="0.25"/>
      <circle cx="160" cy="260" r="4" fill="#93C5FD" opacity="0.5"/>
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
      <path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  );
}

function formatError(message: string): string {
  if (message.includes('Invalid login credentials') || message.includes('invalid_credentials')) {
    return 'Invalid email or password.';
  }
  if (message.includes('User already registered') || message.includes('already been registered')) {
    return 'An account with this email already exists.';
  }
  if (message.includes('Password should be at least')) {
    return 'Password must be at least 6 characters.';
  }
  if (message.includes('Unable to validate email address') || message.includes('invalid email')) {
    return 'Please enter a valid email address.';
  }
  console.error('Unhandled Supabase auth error:', message);
  return 'Something went wrong. Please try again.';
}
