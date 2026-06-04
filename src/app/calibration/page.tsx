'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import ThemeToggle from '@/components/ThemeToggle';
import type { CalibrationPrescription } from '@/lib/schemas';

function CalibrationContent() {
  const { user } = useAuth();
  const router = useRouter();
  const [prescription, setPrescription] = useState<CalibrationPrescription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!user) return;

    async function load() {
      const supabase = createClient();

      // Check if prescription already exists in the profile
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('calibration_prescription')
        .eq('id', user!.id)
        .single();

      if (profileRow?.calibration_prescription) {
        setPrescription(profileRow.calibration_prescription as CalibrationPrescription);
        setLoading(false);
        return;
      }

      // Generate for the first time
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
        return;
      }

      try {
        const res = await fetch('/api/calibration-run', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.access_token}` },
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? 'Failed to generate calibration run');
        }

        const { prescription: generated } = await res.json();
        setPrescription(generated);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [user, router, retryKey]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#211d17] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#8d0b0b] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-gray-500 dark:text-gray-400">Building your first run…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#211d17] flex items-center justify-center px-4">
        <div className="max-w-sm w-full text-center space-y-4">
          <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
          <button
            onClick={() => { setError(''); setLoading(true); setRetryKey(k => k + 1); }}
            className="px-4 py-2 bg-[#8d0b0b] text-white text-sm rounded-lg hover:bg-[#6b0808]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!prescription) return null;

  const distanceLabel =
    prescription.distanceMiles < 1
      ? `${(prescription.distanceMiles * 5280).toFixed(0)} ft (${prescription.distanceMiles} mi)`
      : `${prescription.distanceMiles} mile${prescription.distanceMiles !== 1 ? 's' : ''}`;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#211d17]">
      <nav className="flex items-center justify-between px-6 md:px-10 py-5">
        <span className="text-xl font-bold text-black dark:text-white tracking-tight">Tvara</span>
        <ThemeToggle />
      </nav>

      <div className="max-w-lg mx-auto px-4 py-8 space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#8d0b0b] dark:text-[#c04040] uppercase tracking-wide mb-1">
            Step 1 of 2
          </p>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Your calibration run</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            Complete this run first. Your training plan is built from your actual performance data — not just what you told us.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Distance header */}
          <div className="bg-[#8d0b0b] px-6 py-4">
            <p className="text-[#8d0b0b]/10 text-xs font-semibold uppercase tracking-wide mb-0.5">Distance</p>
            <p className="text-white text-2xl font-bold">{distanceLabel}</p>
            <p className="text-blue-200 text-xs mt-0.5">Easy effort · conversational pace</p>
          </div>

          <div className="px-6 py-5 space-y-5">
            {/* Description */}
            <div>
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">
                How to run it
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                {prescription.description}
              </p>
            </div>

            <div className="border-t border-gray-100 dark:border-gray-700" />

            {/* What to track */}
            <div>
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">
                What to pay attention to
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                {prescription.whatToTrack}
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="space-y-3">
          <Link
            href={`/log?calibration=true&distance=${prescription.distanceMiles}`}
            className="block w-full text-center bg-[#8d0b0b] hover:bg-[#6b0808] text-white font-medium py-3 rounded-lg transition-colors"
          >
            Log this run →
          </Link>
          <Link
            href="/dashboard"
            className="block w-full text-center text-sm text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 py-1"
          >
            Skip for now
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CalibrationPage() {
  return (
    <ProtectedRoute>
      <CalibrationContent />
    </ProtectedRoute>
  );
}
