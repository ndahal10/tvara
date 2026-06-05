'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import ThemeToggle from '@/components/ThemeToggle';
import type { TrainingPlan, UserProfile, RunLog } from '@/lib/schemas';
import type { TrainingZones } from '@/lib/vdot';

// ─── Types ────────────────────────────────────────────────────────────────────

type RaceTimePrediction = { time: string; pacePerMile: string };

type StoredPrediction = {
  vdot: number;
  predictions: {
    fiveK: RaceTimePrediction;
    tenK: RaceTimePrediction;
    halfMarathon: RaceTimePrediction;
  };
  trainingZones: TrainingZones;
  confidence: string;
  reasoning: string;
  feelingLevel: number;
  createdAt: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const DAY_NAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const TYPE_COLOR: Record<string, string> = {
  easy:          'text-emerald-500',
  tempo:         'text-orange-500',
  long:          'text-[#8d0b0b]',
  interval:      'text-violet-500',
  rest:          'text-black/30 dark:text-white/30',
  'cross-train': 'text-teal-500',
};

const TYPE_BG: Record<string, string> = {
  easy:          'bg-emerald-500',
  tempo:         'bg-orange-500',
  long:          'bg-[#8d0b0b]',
  interval:      'bg-violet-500',
  rest:          'bg-black/10 dark:bg-white/10',
  'cross-train': 'bg-teal-500',
};

const ZONE_COLOR: Record<string, string> = {
  easy:       'bg-emerald-500',
  marathon:   'bg-[#8d0b0b]',
  threshold:  'bg-orange-500',
  interval:   'bg-violet-500',
  repetition: 'bg-rose-500',
};

// ─── Utilities ────────────────────────────────────────────────────────────────

function formatPace(v: number) {
  const m = Math.floor(v);
  const s = Math.round((v - m) * 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function shortDate(iso: string) {
  const [, m, d] = iso.split('-');
  return `${parseInt(m)}/${parseInt(d)}`;
}

function parseReasoning(text: string): string[] | null {
  const lines = text.split('\n').map(l => l.replace(/^[•\-]\s*/, '').trim()).filter(Boolean);
  return lines.length > 1 ? lines : null;
}

// Monday=1 … Sunday=7
const todayDow = (() => { const d = new Date().getDay(); return d === 0 ? 7 : d; })();

// ─── Mappers ──────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProfile(row: any): UserProfile {
  return {
    name: row.name, age: row.age, gender: row.gender,
    heightInches: row.height_inches ?? undefined,
    weightLbs: row.weight_lbs, fitnessLevel: row.fitness_level,
    weeklyMileageMiles: row.weekly_mileage_miles,
    raceGoalDistance: row.race_goal_distance ?? undefined,
    injuryHistory: row.injury_history ?? undefined,
    availabilityDays: row.availability_days,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRunLog(row: any): RunLog {
  return {
    date: row.date, distanceMiles: row.distance_miles,
    durationMinutes: row.duration_minutes,
    averagePaceMinsPerMile: row.average_pace_mins_per_mile ?? undefined,
    averageHeartRate: row.average_heart_rate ?? undefined,
    maxHeartRate: row.max_heart_rate ?? undefined,
    cadence: row.cadence ?? undefined, notes: row.notes ?? undefined,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPrediction(row: any): StoredPrediction {
  return {
    vdot: row.vdot, predictions: row.predictions,
    trainingZones: row.training_zones, confidence: row.confidence,
    reasoning: row.reasoning, feelingLevel: row.feeling_level,
    createdAt: row.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPlan(row: any): TrainingPlan {
  return {
    generatedAt: row.generated_at, promptVersion: row.prompt_version,
    weeklyPlan: row.weekly_plan, reasoning: row.reasoning,
  };
}

// ─── UI primitives ────────────────────────────────────────────────────────────

function Panel({
  title, children, action, className = '',
}: {
  title: string; children: React.ReactNode; action?: React.ReactNode; className?: string;
}) {
  return (
    <section className={`bg-white dark:bg-[#211d17] border border-black/[0.07] dark:border-white/[0.07] p-6 ${className}`}>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-[0.25em]">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function EmptyState({ heading, sub, cta }: { heading: string; sub: string; cta?: React.ReactNode }) {
  return (
    <div className="py-12 flex flex-col items-center text-center gap-3">
      <h3 className="font-display text-black dark:text-white text-3xl uppercase leading-none">
        {heading}
      </h3>
      <p className="text-black/40 dark:text-white/40 text-sm max-w-xs text-pretty">{sub}</p>
      {cta}
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function DashboardContent() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  };

  const [plan, setPlan]                         = useState<TrainingPlan | null>(null);
  const [profile, setProfile]                   = useState<UserProfile | null>(null);
  const [logs, setLogs]                         = useState<RunLog[]>([]);
  const [loading, setLoading]                   = useState(true);
  const [error, setError]                       = useState('');
  const [latestPrediction, setLatestPrediction] = useState<StoredPrediction | null>(null);
  const [predictFormOpen, setPredictFormOpen]   = useState(false);
  const [predictLoading, setPredictLoading]     = useState(false);
  const [predictError, setPredictError]         = useState('');
  const [feelingLevel, setFeelingLevel]         = useState(3);
  const [feelingNote, setFeelingNote]           = useState('');
  const [planExpanded, setPlanExpanded]         = useState(false);
  const [stravaBanner, setStravaBanner]         = useState<{ ok: boolean; msg: string } | null>(null);
  const [stravaConnected, setStravaConnected]   = useState<boolean | null>(null);
  const [stravaSyncing, setStravaSyncing]       = useState(false);
  const [sessionToken, setSessionToken]         = useState<string | null>(null);
  const [feedbackRating, setFeedbackRating]     = useState<number | null>(null);
  const [feedbackDone, setFeedbackDone]         = useState(false);
  const [activePlanId, setActivePlanId]         = useState<string | null>(null);

  const userId = user!.id;

  const gridColor  = theme === 'dark' ? '#2e3347' : '#e5e7eb';
  const tickColor  = theme === 'dark' ? '#8892b0' : '#9ca3af';
  const tooltipBg  = theme === 'dark' ? '#1a1d27' : '#ffffff';
  const tooltipBorder = theme === 'dark' ? '#2e3347' : '#e5e7eb';

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('strava') === 'connected') {
      setStravaBanner({ ok: true, msg: 'Strava connected. Go to your profile to sync runs.' });
      router.replace('/dashboard');
    } else if (params.get('strava_error')) {
      setStravaBanner({ ok: false, msg: 'Could not connect Strava. Please try again.' });
      router.replace('/dashboard');
    }
  }, [router]);

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClient();
        const [profileRes, planRes, logsRes, predRes, sessionRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', userId).single(),
          supabase.from('training_plans').select('*').eq('user_id', userId).eq('is_active', true)
            .order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('run_logs').select('*').eq('user_id', userId)
            .order('date', { ascending: false }).limit(10),
          supabase.from('race_predictions').select('*').eq('user_id', userId)
            .order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.auth.getSession(),
        ]);
        if (profileRes.data)  setProfile(mapProfile(profileRes.data));
        if (planRes.data) {
          setPlan(mapPlan(planRes.data));
          setActivePlanId(planRes.data.id);
          // Check if feedback was already submitted for this plan (survives page reload).
          const { data: fb } = await supabase
            .from('plan_feedback')
            .select('id')
            .eq('plan_id', planRes.data.id)
            .maybeSingle();
          if (fb) setFeedbackDone(true);
        }
        if (predRes.data)     setLatestPrediction(mapPrediction(predRes.data));
        setLogs((logsRes.data ?? []).map(mapRunLog).reverse());

        const token = sessionRes.data.session?.access_token;
        if (token) setSessionToken(token);
        if (token) {
          const stravaRes = await fetch('/api/strava/status', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (stravaRes.ok) {
            const stravaData = await stravaRes.json();
            setStravaConnected(stravaData.connected);
          }
        }
      } catch (err) {
        console.error('Dashboard fetch failed:', err);
        setError('Failed to load your data. Please refresh.');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [userId]);

  async function handleStravaSync() {
    setStravaSyncing(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch('/api/strava/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Sync failed');

      if (data.imported > 0) {
        setFeedbackRating(null);
        setFeedbackDone(false);
        // Refetch logs and plan so the dashboard reflects the new data.
        const supabase2 = createClient();
        const [planRes, logsRes] = await Promise.all([
          supabase2.from('training_plans').select('*').eq('user_id', userId).eq('is_active', true)
            .order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase2.from('run_logs').select('*').eq('user_id', userId)
            .order('date', { ascending: false }).limit(10),
        ]);
        if (planRes.data) {
          setPlan(mapPlan(planRes.data));
          setActivePlanId(planRes.data.id);
        }
        setLogs((logsRes.data ?? []).map(mapRunLog).reverse());
      }

      const n = data.imported as number;
      if (n === 0) {
        setStravaBanner({ ok: true, msg: 'Already up to date.' });
      } else {
        const runsPart = `${n} new run${n === 1 ? '' : 's'} imported`;
        const msg = data.planGenerated
          ? `${runsPart} — plan updated.`
          : data.planLimitReached
          ? `${runsPart} — plan limit reached for today.`
          : `${runsPart}.`;
        setStravaBanner({ ok: true, msg });
      }
    } catch (err) {
      setStravaBanner({ ok: false, msg: err instanceof Error ? err.message : 'Sync failed.' });
    } finally {
      setStravaSyncing(false);
    }
  }

  async function handleFeedback(rating: number) {
    if (feedbackDone) return;
    setFeedbackRating(rating);
    setFeedbackDone(true);
    if (!sessionToken) return;
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ rating }),
      });
    } catch { /* non-fatal */ }
  }

  async function handleGetPrediction(e: React.FormEvent) {
    e.preventDefault();
    setPredictLoading(true);
    setPredictError('');
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error('No session');
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ feelingLevel, feelingNote: feelingNote.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) { setPredictError(data.error ?? 'Failed to generate prediction'); return; }
      setLatestPrediction(data.prediction);
      setPredictFormOpen(false);
      setFeelingNote('');
    } catch {
      setPredictError('Failed to generate prediction. Please try again.');
    } finally {
      setPredictLoading(false);
    }
  }

  // ── Loading / error states ─────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#181510]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#8d0b0b] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-black/40 dark:text-white/40 tracking-[0.2em] uppercase">Loading…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#181510]">
        <div className="text-center space-y-3">
          <p className="text-red-500 text-sm">{error}</p>
          <button onClick={() => window.location.reload()}
            className="text-xs text-[#8d0b0b] underline tracking-wide">
            Try again
          </button>
        </div>
      </div>
    );
  }

  // ── Derived data ───────────────────────────────────────────────────────────

  const hrData      = logs.filter(l => l.averageHeartRate != null).map(l => ({ date: shortDate(l.date), hr: l.averageHeartRate }));
  const paceData    = logs.filter(l => l.averagePaceMinsPerMile != null).map(l => ({ date: shortDate(l.date), pace: l.averagePaceMinsPerMile }));
  const mileageData = logs.map(l => ({ date: shortDate(l.date), miles: l.distanceMiles }));

  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const milesThisWeek = logs.filter(l => new Date(l.date) >= weekAgo).reduce((s, l) => s + l.distanceMiles, 0);
  const bestPace      = logs.filter(l => l.averagePaceMinsPerMile != null).reduce<number | null>((b, l) => b === null ? l.averagePaceMinsPerMile! : Math.min(b, l.averagePaceMinsPerMile!), null);
  const longestRun    = logs.length > 0 ? Math.max(...logs.map(l => l.distanceMiles)) : null;
  const totalHours    = logs.reduce((s, l) => s + l.durationMinutes, 0) / 60;

  const stats = [
    { label: 'Miles this week', value: milesThisWeek > 0 ? milesThisWeek.toFixed(1) : '—', unit: milesThisWeek > 0 ? 'mi' : '' },
    { label: 'Runs logged',     value: logs.length > 0 ? String(logs.length) : '—',         unit: '' },
    { label: 'Best pace',       value: bestPace != null ? formatPace(bestPace) : '—',        unit: bestPace != null ? '/mi' : '' },
    { label: 'Longest run',     value: longestRun != null ? longestRun.toFixed(1) : '—',     unit: longestRun != null ? 'mi' : '' },
    { label: 'Total time',      value: totalHours > 0 ? totalHours.toFixed(1) : '—',         unit: totalHours > 0 ? 'hr' : '' },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#181510] transition-colors duration-300">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <header className="bg-white dark:bg-[#181510] border-b border-black/[0.07] dark:border-white/[0.07] sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-black dark:text-white text-lg font-bold tracking-widest uppercase">Tvara</span>
            {profile?.fitnessLevel && (
              <span className="text-[10px] font-bold px-2 py-1 border border-[#8d0b0b]/30 text-[#8d0b0b] uppercase tracking-widest">
                {profile.fitnessLevel}
              </span>
            )}
          </div>
          {profile?.name && (
            <span className="hidden md:block text-black/40 dark:text-white/40 text-sm font-medium tracking-wide">
              Hey, {profile.name}
            </span>
          )}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/profile"
              title="Profile"
              className="w-8 h-8 flex items-center justify-center text-black/35 dark:text-white/35 hover:text-black dark:hover:text-white transition-colors rounded-sm hover:bg-black/5 dark:hover:bg-white/5"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M2.5 13.5c0-2.485 2.462-4.5 5.5-4.5s5.5 2.015 5.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </Link>
            <div className="w-px h-4 bg-black/10 dark:bg-white/10 mx-1" />
            <button
              onClick={handleSignOut}
              className="text-black/35 dark:text-white/35 hover:text-black dark:hover:text-white text-[11px] font-medium tracking-wide transition-colors px-1"
            >
              Sign out
            </button>
            {stravaConnected && (
              <button
                onClick={handleStravaSync}
                disabled={stravaSyncing}
                title="Sync runs from Strava"
                className="ml-1 border border-black/15 dark:border-white/15 hover:border-[#8d0b0b] disabled:opacity-40 text-black/50 dark:text-white/50 hover:text-[#8d0b0b] text-[11px] font-bold tracking-widest uppercase px-4 py-2 transition-colors flex items-center gap-1.5"
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={stravaSyncing ? 'animate-spin' : ''}>
                  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                {stravaSyncing ? 'SYNCING…' : 'STRAVA'}
              </button>
            )}
            <Link
              href="/log"
              className="ml-1 bg-[#8d0b0b] hover:bg-[#6b0808] text-white text-[11px] font-bold tracking-widest uppercase px-4 py-2 transition-colors"
            >
              + LOG RUN
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-8 space-y-5">

        {/* ── Strava connect nudge ────────────────────────────────────────── */}
        {stravaConnected === false && (
          <div className="border border-black/[0.07] dark:border-white/[0.07] bg-white dark:bg-[#211d17] px-5 py-3 flex items-center justify-between">
            <span className="text-sm text-black/60 dark:text-white/60">Connect Strava to auto-import your runs.</span>
            <a href="/api/strava/connect"
              className="text-[11px] font-bold text-[#8d0b0b] hover:text-[#6b0808] uppercase tracking-widest ml-4 whitespace-nowrap transition-colors">
              Connect →
            </a>
          </div>
        )}

        {/* ── Strava banner ───────────────────────────────────────────────── */}
        {stravaBanner && (
          <div className={`px-5 py-3 flex items-center justify-between border ${
            stravaBanner.ok
              ? 'border-emerald-400/30 bg-emerald-50 dark:bg-emerald-900/10'
              : 'border-red-400/30 bg-red-50 dark:bg-red-900/10'
          }`}>
            <span className={`text-sm ${stravaBanner.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {stravaBanner.msg}
            </span>
            <button onClick={() => setStravaBanner(null)}
              className="text-xs text-black/30 dark:text-white/30 hover:text-black dark:hover:text-white ml-4 transition-colors">
              ✕
            </button>
          </div>
        )}

        {/* ── Profile nudge ───────────────────────────────────────────────── */}
        {!profile && (
          <div className="border border-amber-400/30 bg-amber-50 dark:bg-amber-900/10 px-5 py-3 flex items-center justify-between">
            <span className="text-sm text-amber-700 dark:text-amber-400">Complete your profile to get a personalised plan.</span>
            <Link href="/onboarding" className="text-sm font-bold text-amber-700 dark:text-amber-400 underline ml-4 whitespace-nowrap">
              Set up →
            </Link>
          </div>
        )}

        {/* ── Stats row ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map(stat => (
            <div key={stat.label} className="bg-white dark:bg-[#211d17] border border-black/[0.07] dark:border-white/[0.07] p-5">
              <p className="font-display text-black dark:text-white text-[clamp(28px,4vw,44px)] leading-none tracking-tight">
                {stat.value}
                {stat.unit && <span className="text-lg ml-1 text-black/40 dark:text-white/40">{stat.unit}</span>}
              </p>
              <p className="text-[10px] font-semibold text-black/40 dark:text-white/40 uppercase tracking-[0.2em] mt-2">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* ── Main grid: Training plan + Race predictions ──────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Training plan — 3/5 */}
          <div className="lg:col-span-3">
            {plan ? (
              <Panel
                title="This week's plan"
                action={
                  <span className="text-[10px] text-black/30 dark:text-white/30 tracking-wide">
                    {new Date(plan.generatedAt).toLocaleDateString()}
                  </span>
                }
              >
                {/* Week strip */}
                <div className="grid grid-cols-7 gap-1.5 mb-5">
                  {plan.weeklyPlan.map((run) => {
                    const isToday = run.dayOfWeek === todayDow;
                    const isRest  = run.type === 'rest';
                    return (
                      <div
                        key={run.dayOfWeek}
                        className={`flex flex-col items-center py-3 px-1 border transition-colors ${
                          isToday
                            ? 'border-[#8d0b0b] bg-[#8d0b0b]/5'
                            : 'border-black/[0.07] dark:border-white/[0.07]'
                        }`}
                      >
                        <span className={`text-[9px] font-bold tracking-widest ${
                          isToday ? 'text-[#8d0b0b]' : 'text-black/40 dark:text-white/40'
                        }`}>
                          {DAY_NAMES[run.dayOfWeek - 1]}
                        </span>
                        <div className={`my-2 w-1.5 h-1.5 rounded-full ${isRest ? 'bg-black/15 dark:bg-white/15' : TYPE_BG[run.type] ?? 'bg-gray-400'}`} />
                        {run.distanceMiles != null && !isRest ? (
                          <span className="text-[10px] font-bold text-black dark:text-white">{run.distanceMiles}</span>
                        ) : (
                          <span className="text-[10px] text-black/20 dark:text-white/20">—</span>
                        )}
                        <span className={`text-[8px] font-semibold uppercase tracking-wider mt-0.5 ${TYPE_COLOR[run.type] ?? 'text-gray-400'}`}>
                          {run.type === 'cross-train' ? 'XT' : run.type}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Day descriptions */}
                <div className="space-y-1.5 mb-4">
                  {plan.weeklyPlan.filter(r => r.type !== 'rest').map((run) => (
                    <div key={run.dayOfWeek} className="flex gap-3 items-start py-2 border-b border-black/[0.05] dark:border-white/[0.05] last:border-0">
                      <span className="text-[10px] font-bold text-black/40 dark:text-white/40 w-8 flex-shrink-0 mt-0.5 tracking-wider">
                        {DAY_NAMES[run.dayOfWeek - 1]}
                      </span>
                      <div className={`mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0 ${TYPE_BG[run.type] ?? 'bg-gray-400'}`} />
                      <p className="text-xs text-black/70 dark:text-white/70 leading-snug text-pretty flex-1">
                        {run.description}
                      </p>
                      {run.distanceMiles != null && (
                        <span className="text-xs font-semibold text-black/40 dark:text-white/40 flex-shrink-0">
                          {run.distanceMiles} mi
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Reasoning — collapsible */}
                <button
                  onClick={() => setPlanExpanded(v => !v)}
                  className="flex items-center gap-2 text-[10px] font-bold text-black/30 dark:text-white/30 uppercase tracking-[0.2em] hover:text-black/60 dark:hover:text-white/60 transition-colors"
                >
                  <span>{planExpanded ? '▲' : '▼'}</span> Why this plan?
                </button>

                {planExpanded && (
                  <div className="mt-3 pt-3 border-t border-black/[0.06] dark:border-white/[0.06]">
                    {(() => {
                      const bullets = parseReasoning(plan.reasoning);
                      return bullets ? (
                        <ul className="space-y-2">
                          {bullets.map((line, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="mt-1.5 w-1 h-1 rounded-full bg-[#8d0b0b] flex-shrink-0" />
                              <span className="text-xs text-black/60 dark:text-white/60 leading-snug">{line}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-black/60 dark:text-white/60 leading-relaxed">{plan.reasoning}</p>
                      );
                    })()}
                  </div>
                )}

                {/* Plan feedback */}
                <div className="mt-4 pt-4 border-t border-black/[0.06] dark:border-white/[0.06]">
                  {feedbackDone ? (
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-[0.2em]">
                      Thanks for the feedback
                    </p>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-bold text-black/30 dark:text-white/30 uppercase tracking-[0.2em] whitespace-nowrap">
                        Plan feel?
                      </span>
                      {[
                        { n: 1, label: 'Too hard' },
                        { n: 2, label: 'A bit much' },
                        { n: 3, label: 'Just right' },
                        { n: 4, label: 'Could do more' },
                        { n: 5, label: 'Too easy' },
                      ].map(({ n, label }) => (
                        <button
                          key={n}
                          type="button"
                          title={label}
                          onClick={() => handleFeedback(n)}
                          className={`flex-1 py-1.5 text-xs font-bold border transition-colors ${
                            feedbackRating === n
                              ? 'border-[#8d0b0b] bg-[#8d0b0b]/10 text-[#8d0b0b]'
                              : 'border-black/10 dark:border-white/10 text-black/40 dark:text-white/40 hover:border-black/30 dark:hover:border-white/30'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Panel>
            ) : (
              <Panel title="This week's plan">
                <EmptyState
                  heading="No plan yet."
                  sub="Log your first run and we'll build a personalised weekly plan for you."
                  cta={
                    <Link href="/log" className="bg-[#8d0b0b] hover:bg-[#6b0808] text-white text-xs font-bold tracking-widest uppercase px-8 py-3 transition-colors">
                      LOG YOUR FIRST RUN
                    </Link>
                  }
                />
              </Panel>
            )}
          </div>

          {/* Race predictions — 2/5 */}
          <div className="lg:col-span-2">
            <Panel
              title="Race predictions"
              action={
                latestPrediction && !predictFormOpen ? (
                  <button onClick={() => setPredictFormOpen(true)}
                    className="text-[10px] font-bold text-[#8d0b0b] hover:text-[#6b0808] uppercase tracking-[0.2em] transition-colors">
                    Refresh
                  </button>
                ) : undefined
              }
              className="h-full"
            >
              {latestPrediction && !predictFormOpen ? (
                <div className="space-y-6">
                  {/* VDOT score */}
                  <div className="flex items-end gap-3">
                    <span className="font-display text-[#8d0b0b] text-[72px] leading-none">
                      {latestPrediction.vdot.toFixed(1)}
                    </span>
                    <div className="pb-2">
                      <p className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-[0.2em]">VDOT</p>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 ${
                        latestPrediction.confidence === 'high'
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : latestPrediction.confidence === 'moderate'
                          ? 'bg-amber-500/10 text-amber-500'
                          : 'bg-black/10 dark:bg-white/10 text-black/40 dark:text-white/40'
                      }`}>
                        {latestPrediction.confidence}
                      </span>
                    </div>
                  </div>

                  {/* Race times */}
                  <div className="space-y-2">
                    {[
                      { label: '5K',   data: latestPrediction.predictions.fiveK },
                      { label: '10K',  data: latestPrediction.predictions.tenK },
                      { label: 'HALF', data: latestPrediction.predictions.halfMarathon },
                    ].map(({ label, data }) => (
                      <div key={label} className="flex items-baseline justify-between py-2 border-b border-black/[0.06] dark:border-white/[0.06] last:border-0">
                        <span className="font-display text-black/40 dark:text-white/40 text-sm tracking-widest">{label}</span>
                        <div className="text-right">
                          <span className="font-display text-black dark:text-white text-xl tabular-nums">{data.time}</span>
                          <span className="text-[10px] text-black/30 dark:text-white/30 ml-2">{data.pacePerMile}/mi</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Training zones */}
                  <div>
                    <p className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-[0.25em] mb-3">Training zones</p>
                    <div className="space-y-1.5">
                      {(
                        [
                          { key: 'easy',       label: 'Easy'   },
                          { key: 'marathon',   label: 'Marathon' },
                          { key: 'threshold',  label: 'Threshold' },
                          { key: 'interval',   label: 'Interval' },
                          { key: 'repetition', label: 'Rep'    },
                        ] as const
                      ).map(({ key, label }) => {
                        const zone = latestPrediction.trainingZones[key];
                        return (
                          <div key={key} className="flex items-center gap-2.5">
                            <div className={`w-0.5 h-4 flex-shrink-0 ${ZONE_COLOR[key]}`} />
                            <span className="text-xs text-black/50 dark:text-white/50 w-20 flex-shrink-0">{label}</span>
                            <span className="text-xs font-semibold text-black dark:text-white tabular-nums">
                              {zone.fast} – {zone.slow}
                              <span className="text-[10px] font-normal text-black/30 dark:text-white/30 ml-1">/mi</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-[10px] text-black/20 dark:text-white/20 tracking-wide">
                    {new Date(latestPrediction.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ) : !predictFormOpen ? (
                <EmptyState
                  heading="Know your potential."
                  sub="We'll compute your VDOT score and predict your 5K, 10K, and half marathon times."
                  cta={
                    <button onClick={() => setPredictFormOpen(true)}
                      className="bg-[#8d0b0b] hover:bg-[#6b0808] text-white text-xs font-bold tracking-widest uppercase px-8 py-3 transition-colors">
                      GET PREDICTIONS
                    </button>
                  }
                />
              ) : (
                <form onSubmit={handleGetPrediction} className="space-y-6">
                  <div>
                    <p className="text-xs font-semibold text-black/60 dark:text-white/60 uppercase tracking-[0.2em] mb-3">
                      How are you feeling?
                    </p>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { level: 1, label: 'Very tired' },
                        { level: 2, label: 'Tired'      },
                        { level: 3, label: 'Normal'     },
                        { level: 4, label: 'Good'       },
                        { level: 5, label: 'Peak'       },
                      ].map(({ level, label }) => (
                        <button key={level} type="button" onClick={() => setFeelingLevel(level)}
                          className={`py-2.5 text-[9px] font-bold uppercase tracking-wider border transition-colors ${
                            feelingLevel === level
                              ? 'bg-[#8d0b0b] border-[#8d0b0b] text-white'
                              : 'border-black/10 dark:border-white/10 text-black/40 dark:text-white/40 hover:border-[#8d0b0b]/50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-[0.2em] block mb-2">
                      Notes <span className="font-normal">(optional)</span>
                    </label>
                    <textarea rows={2} value={feelingNote} onChange={e => setFeelingNote(e.target.value)}
                      maxLength={200} placeholder="e.g. legs feel heavy after yesterday's long run"
                      className="w-full text-xs bg-transparent border-b border-black/20 dark:border-white/20 focus:border-[#8d0b0b] py-2 text-black dark:text-white placeholder-black/25 dark:placeholder-white/20 outline-none resize-none transition-colors"
                    />
                  </div>

                  {predictError && <p className="text-xs text-red-500">{predictError}</p>}

                  <div className="flex items-center gap-4">
                    <button type="submit" disabled={predictLoading}
                      className="bg-[#8d0b0b] hover:bg-[#6b0808] disabled:opacity-40 text-white text-xs font-bold tracking-widest uppercase px-6 py-2.5 transition-colors flex items-center gap-2">
                      {predictLoading && <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                      {predictLoading ? 'Analyzing…' : 'Get predictions'}
                    </button>
                    <button type="button" onClick={() => { setPredictFormOpen(false); setPredictError(''); }}
                      className="text-xs text-black/30 dark:text-white/30 hover:text-black dark:hover:text-white transition-colors">
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </Panel>
          </div>
        </div>

        {/* ── Charts row ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {/* Mileage */}
          <Panel title="Mileage" className="md:col-span-1">
            {mileageData.length === 0 ? (
              <div className="h-36 flex items-center justify-center text-xs text-black/30 dark:text-white/30 tracking-wide">
                No runs logged yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={mileageData} barSize={14}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 0, fontSize: 11 }}
                    formatter={(v: number | undefined) => [`${v ?? 0} mi`, 'Distance']} />
                  <Bar dataKey="miles" fill="#8d0b0b" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Panel>

          {/* Heart rate */}
          <Panel title="Avg Heart Rate">
            {hrData.length === 0 ? (
              <div className="h-36 flex items-center justify-center text-xs text-black/30 dark:text-white/30 tracking-wide">
                No HR data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={hrData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} width={32} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 0, fontSize: 11 }}
                    formatter={(v: number | undefined) => [`${v ?? 0} bpm`, 'Avg HR']} />
                  <Line type="monotone" dataKey="hr" stroke="#ef4444" strokeWidth={2} dot={{ r: 2, fill: '#ef4444' }} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Panel>

          {/* Pace */}
          <Panel title="Avg Pace">
            {paceData.length === 0 ? (
              <div className="h-36 flex items-center justify-center text-xs text-black/30 dark:text-white/30 tracking-wide">
                No pace data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={paceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} width={36}
                    reversed domain={['auto', 'auto']} tickFormatter={formatPace} />
                  <Tooltip contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 0, fontSize: 11 }}
                    formatter={(v: number | undefined) => [formatPace(v ?? 0) + ' /mi', 'Pace']} />
                  <Line type="monotone" dataKey="pace" stroke="#8d0b0b" strokeWidth={2} dot={{ r: 2, fill: '#8d0b0b' }} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Panel>

        </div>
      </main>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
