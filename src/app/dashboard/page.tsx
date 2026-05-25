'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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

// ─── Utilities ────────────────────────────────────────────────────────────────

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function parseReasoning(text: string): string[] | null {
  const lines = text.split('\n').map(l => l.replace(/^[•\-]\s*/, '').trim()).filter(Boolean);
  return lines.length > 1 ? lines : null;
}

const TYPE_BADGE: Record<string, string> = {
  easy:          'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  tempo:         'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
  long:          'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
  interval:      'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400',
  rest:          'bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500',
  'cross-train': 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400',
};

const TYPE_DOT: Record<string, string> = {
  easy:          'bg-emerald-400',
  tempo:         'bg-orange-400',
  long:          'bg-blue-400',
  interval:      'bg-violet-400',
  rest:          'bg-gray-300 dark:bg-gray-600',
  'cross-train': 'bg-teal-400',
};

function formatPace(minsPerMile: number) {
  const m = Math.floor(minsPerMile);
  const s = Math.round((minsPerMile - m) * 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function shortDate(iso: string) {
  const [, m, d] = iso.split('-');
  return `${parseInt(m)}/${parseInt(d)}`;
}

// ─── Supabase row → domain type mappers ───────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProfile(row: any): UserProfile {
  return {
    name: row.name,
    age: row.age,
    gender: row.gender,
    weightLbs: row.weight_lbs,
    fitnessLevel: row.fitness_level,
    weeklyMileageMiles: row.weekly_mileage_miles,
    injuryHistory: row.injury_history ?? undefined,
    availabilityDays: row.availability_days,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRunLog(row: any): RunLog {
  return {
    date: row.date,
    distanceMiles: row.distance_miles,
    durationMinutes: row.duration_minutes,
    averagePaceMinsPerMile: row.average_pace_mins_per_mile ?? undefined,
    averageHeartRate: row.average_heart_rate ?? undefined,
    maxHeartRate: row.max_heart_rate ?? undefined,
    cadence: row.cadence ?? undefined,
    notes: row.notes ?? undefined,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPrediction(row: any): StoredPrediction {
  return {
    vdot: row.vdot,
    predictions: row.predictions,
    trainingZones: row.training_zones,
    confidence: row.confidence,
    reasoning: row.reasoning,
    feelingLevel: row.feeling_level,
    createdAt: row.created_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPlan(row: any): TrainingPlan {
  return {
    generatedAt: row.generated_at,
    promptVersion: row.prompt_version,
    weeklyPlan: row.weekly_plan,
    reasoning: row.reasoning,
  };
}

// ─── Subcomponents ─────────────────────────────────────────────────────────────

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-6">
      <h2 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-5">
        {title}
      </h2>
      {children}
    </section>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-40 flex items-center justify-center text-sm text-gray-400 dark:text-gray-500">
      {message}
    </div>
  );
}

// ─── Dashboard content ────────────────────────────────────────────────────────

function DashboardContent() {
  const { user } = useAuth();

  const [plan, setPlan]                     = useState<TrainingPlan | null>(null);
  const [profile, setProfile]               = useState<UserProfile | null>(null);
  const [logs, setLogs]                     = useState<RunLog[]>([]);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState('');

  const [latestPrediction, setLatestPrediction] = useState<StoredPrediction | null>(null);
  const [predictFormOpen, setPredictFormOpen]   = useState(false);
  const [predictLoading, setPredictLoading]     = useState(false);
  const [predictError, setPredictError]         = useState('');
  const [feelingLevel, setFeelingLevel]         = useState(3);
  const [feelingNote, setFeelingNote]           = useState('');

  const userId = user!.id;

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClient();

        const [profileRes, planRes, logsRes, predRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', userId).single(),
          supabase
            .from('training_plans')
            .select('*')
            .eq('user_id', userId)
            .eq('is_active', true)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from('run_logs')
            .select('*')
            .eq('user_id', userId)
            .order('date', { ascending: false })
            .limit(10),
          supabase
            .from('race_predictions')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

        if (profileRes.data)  setProfile(mapProfile(profileRes.data));
        if (planRes.data)     setPlan(mapPlan(planRes.data));
        if (predRes.data)     setLatestPrediction(mapPrediction(predRes.data));

        const fetchedLogs = (logsRes.data ?? []).map(mapRunLog);
        setLogs(fetchedLogs.reverse());
      } catch (err) {
        console.error('Dashboard fetch failed:', err);
        setError('Failed to load your data. Please refresh.');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [userId]);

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
      if (!res.ok) {
        setPredictError(data.error ?? 'Failed to generate prediction');
        return;
      }

      setLatestPrediction(data.prediction);
      setPredictFormOpen(false);
      setFeelingNote('');
    } catch {
      setPredictError('Failed to generate prediction. Please try again.');
    } finally {
      setPredictLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 dark:text-gray-500">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="text-sm text-indigo-600 dark:text-indigo-400 underline">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const hrData = logs
    .filter(l => l.averageHeartRate != null)
    .map(l => ({ date: shortDate(l.date), hr: l.averageHeartRate }));

  const paceData = logs
    .filter(l => l.averagePaceMinsPerMile != null)
    .map(l => ({ date: shortDate(l.date), pace: l.averagePaceMinsPerMile }));

  const mileageData = logs.map(l => ({ date: shortDate(l.date), miles: l.distanceMiles }));

  const totalMilesThisWeek = (() => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return logs
      .filter(l => new Date(l.date) >= weekAgo)
      .reduce((sum, l) => sum + l.distanceMiles, 0);
  })();

  const bestPace = (() => {
    const paced = logs.filter(l => l.averagePaceMinsPerMile != null);
    if (paced.length === 0) return null;
    const best = Math.min(...paced.map(l => l.averagePaceMinsPerMile!));
    return best;
  })();

  const longestRun = logs.length > 0 ? Math.max(...logs.map(l => l.distanceMiles)) : null;

  const totalHours = (() => {
    const mins = logs.reduce((sum, l) => sum + l.durationMinutes, 0);
    return mins > 0 ? (mins / 60).toFixed(1) : null;
  })();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">PaceWise</h1>
            <div className="flex items-center gap-2">
              {profile?.name && (
                <p className="text-xs text-gray-400 dark:text-gray-500">Hey, {profile.name}</p>
              )}
              {profile?.fitnessLevel && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 capitalize">
                  {profile.fitnessLevel}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/log"
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
            >
              + Log run
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">

        {/* Onboarding nudge */}
        {!profile && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-sm text-amber-800 dark:text-amber-300 flex items-center justify-between">
            <span>Complete your profile to get a personalised plan.</span>
            <Link href="/onboarding" className="font-semibold underline ml-3 whitespace-nowrap">
              Set up →
            </Link>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {[
            {
              label: 'Miles this week',
              value: totalMilesThisWeek > 0 ? `${totalMilesThisWeek.toFixed(1)} mi` : '—',
            },
            {
              label: 'Runs logged',
              value: logs.length > 0 ? String(logs.length) : '—',
            },
            {
              label: 'Avg HR',
              value: hrData.length > 0
                ? `${Math.round(hrData.reduce((s, d) => s + (d.hr ?? 0), 0) / hrData.length)} bpm`
                : '—',
            },
            {
              label: 'Best pace',
              value: (() => {
                if (bestPace == null) return '—';
                const m = Math.floor(bestPace);
                const s = Math.round((bestPace - m) * 60).toString().padStart(2, '0');
                return `${m}:${s}/mi`;
              })(),
            },
            {
              label: 'Longest run',
              value: longestRun != null ? `${longestRun.toFixed(1)} mi` : '—',
            },
            {
              label: 'Total time',
              value: totalHours != null ? `${totalHours} hr` : '—',
            },
          ].map(stat => (
            <div key={stat.label} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-3 sm:p-4 text-center">
              <p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white truncate">{stat.value}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 leading-tight">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Mileage chart */}
        <SectionCard title="Mileage">
          {mileageData.length === 0 ? (
            <EmptyChart message="Log runs to see your mileage history." />
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={mileageData} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} width={30} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 12 }}
                  formatter={(v: number | undefined) => [`${v ?? 0} mi`, 'Distance']}
                />
                <Bar dataKey="miles" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>

        {/* HR and Pace charts side by side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Avg HR */}
          <SectionCard title="Avg Heart Rate">
            {hrData.length === 0 ? (
              <EmptyChart message="No HR data yet. Add a HR monitor to your runs." />
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={hrData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} width={35} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 12 }}
                    formatter={(v: number | undefined) => [`${v ?? 0} bpm`, 'Avg HR']}
                  />
                  <Line type="monotone" dataKey="hr" stroke="#ef4444" strokeWidth={2} dot={{ r: 3, fill: '#ef4444' }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </SectionCard>

          {/* Avg Pace */}
          <SectionCard title="Avg Pace">
            {paceData.length === 0 ? (
              <EmptyChart message="No pace data yet. Log pace with your next run." />
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={paceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#9ca3af' }}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                    reversed
                    domain={['auto', 'auto']}
                    tickFormatter={formatPace}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 12 }}
                    formatter={(v: number | undefined) => [formatPace(v ?? 0) + ' /mi', 'Pace']}
                  />
                  <Line type="monotone" dataKey="pace" stroke="#6366f1" strokeWidth={2} dot={{ r: 3, fill: '#6366f1' }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </SectionCard>
        </div>

        {/* Training plan */}
        {plan ? (
          <SectionCard title="This week's plan">
            <div className="flex items-center justify-between -mt-1 mb-4">
              <span className="text-xs text-gray-400 dark:text-gray-500">
                Generated {new Date(plan.generatedAt).toLocaleDateString()}
              </span>
            </div>

            <div className="space-y-2 mb-5">
              {plan.weeklyPlan.map((run) => (
                <div
                  key={run.dayOfWeek}
                  className="flex items-start gap-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 p-3"
                >
                  <div className={`mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0 ${TYPE_DOT[run.type] ?? 'bg-gray-300'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                        {DAY_NAMES[run.dayOfWeek - 1]}
                      </span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {run.distanceMiles != null && (
                          <span className="text-xs text-gray-400 dark:text-gray-500">{run.distanceMiles} mi</span>
                        )}
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${TYPE_BADGE[run.type] ?? 'bg-gray-100 text-gray-600'}`}>
                          {run.type}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">{run.description}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700 p-4">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
                Why this plan?
              </p>
              {(() => {
                const bullets = parseReasoning(plan.reasoning);
                return bullets ? (
                  <ul className="space-y-2.5">
                    {bullets.map((line, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                        <span className="text-sm text-gray-600 dark:text-gray-300 leading-snug">{line}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{plan.reasoning}</p>
                );
              })()}
            </div>
          </SectionCard>
        ) : (
          <SectionCard title="Training plan">
            <div className="text-center py-10">
              <p className="text-gray-500 dark:text-gray-400 mb-1">No plan generated yet.</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mb-5">Log your first run and we'll build one for you.</p>
              <Link
                href="/log"
                className="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6 py-2.5 rounded-xl transition-colors text-sm"
              >
                Log your first run
              </Link>
            </div>
          </SectionCard>
        )}

        {/* Race Predictions */}
        <SectionCard title="Race Predictions">
          {latestPrediction && !predictFormOpen ? (
            <>
              {/* Header row */}
              <div className="flex items-center justify-between -mt-1 mb-5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    VDOT {latestPrediction.vdot.toFixed(1)}
                  </span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                    latestPrediction.confidence === 'high'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                      : latestPrediction.confidence === 'moderate'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                      : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                  }`}>
                    {latestPrediction.confidence} confidence
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    {new Date(latestPrediction.createdAt).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => setPredictFormOpen(true)}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Refresh
                  </button>
                </div>
              </div>

              {/* Predicted times */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
                {(
                  [
                    { label: '5K',            data: latestPrediction.predictions.fiveK },
                    { label: '10K',           data: latestPrediction.predictions.tenK },
                    { label: 'Half Marathon', data: latestPrediction.predictions.halfMarathon },
                  ] as const
                ).map(({ label, data }) => (
                  <div
                    key={label}
                    className="bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-700 p-3 text-center"
                  >
                    <p className="text-xs font-medium text-gray-400 dark:text-gray-500 mb-1">{label}</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-white tabular-nums">{data.time}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{data.pacePerMile}/mi</p>
                  </div>
                ))}
              </div>

              {/* Training zones */}
              <div className="mb-5">
                <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
                  Training Zones
                </p>
                <div className="space-y-1.5">
                  {(
                    [
                      { key: 'easy',       label: 'Easy',        color: 'bg-emerald-400' },
                      { key: 'marathon',   label: 'Marathon',    color: 'bg-blue-400'    },
                      { key: 'threshold',  label: 'Threshold',   color: 'bg-orange-400'  },
                      { key: 'interval',   label: 'Interval',    color: 'bg-violet-400'  },
                      { key: 'repetition', label: 'Repetition',  color: 'bg-rose-400'    },
                    ] as const
                  ).map(({ key, label, color }) => {
                    const zone = latestPrediction.trainingZones[key];
                    return (
                      <div key={key} className="flex items-center gap-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 px-3 py-2">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${color}`} />
                        <span className="text-sm text-gray-700 dark:text-gray-300 w-24 flex-shrink-0">{label}</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-white tabular-nums">
                          {zone.fast} – {zone.slow}
                          <span className="text-xs font-normal text-gray-400 dark:text-gray-500 ml-1">/mi</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reasoning */}
              <div className="rounded-xl bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-gray-700 p-4">
                <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
                  How we calculated this
                </p>
                {(() => {
                  const bullets = parseReasoning(latestPrediction.reasoning);
                  return bullets ? (
                    <ul className="space-y-2.5">
                      {bullets.map((line, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                          <span className="text-sm text-gray-600 dark:text-gray-300 leading-snug">{line}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{latestPrediction.reasoning}</p>
                  );
                })()}
              </div>
            </>
          ) : (
            <>
              {!predictFormOpen && (
                <div className="text-center py-8">
                  <p className="text-gray-500 dark:text-gray-400 mb-1">Analyze your race potential</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500 mb-5">
                    We'll compute your VDOT score and predict 5K, 10K, and half marathon times — plus the exact training paces for every workout type.
                  </p>
                  <button
                    onClick={() => setPredictFormOpen(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-xl transition-colors"
                  >
                    Get predictions
                  </button>
                </div>
              )}

              {predictFormOpen && (
                <form onSubmit={handleGetPrediction} className="space-y-5">
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                      How are you feeling today?
                    </p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[
                        { level: 1, label: 'Very tired' },
                        { level: 2, label: 'Tired'      },
                        { level: 3, label: 'Normal'     },
                        { level: 4, label: 'Good'       },
                        { level: 5, label: 'Peak form'  },
                      ].map(({ level, label }) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setFeelingLevel(level)}
                          className={`rounded-xl border py-2.5 text-xs font-medium transition-colors ${
                            feelingLevel === level
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      Anything to add? <span className="font-normal text-gray-400">(optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      value={feelingNote}
                      onChange={e => setFeelingNote(e.target.value)}
                      maxLength={200}
                      placeholder="e.g. legs feel heavy after yesterday's long run"
                      className="w-full text-sm rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
                    />
                  </div>

                  {predictError && (
                    <p className="text-sm text-red-500">{predictError}</p>
                  )}

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={predictLoading}
                      className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium px-5 py-2 rounded-xl transition-colors flex items-center gap-2"
                    >
                      {predictLoading && (
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      )}
                      {predictLoading ? 'Analyzing…' : 'Get predictions'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setPredictFormOpen(false); setPredictError(''); }}
                      className="text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </SectionCard>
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
