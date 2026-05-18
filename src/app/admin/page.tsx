'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import AdminShell from '@/components/AdminShell';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Stats {
  totalUsers: number;
  totalRuns: number;
  totalPlans: number;
  runsToday: number;
  plansToday: number;
  activeUsersThisWeek: number;
  recentRuns: {
    user_id: string;
    date: string;
    distance_miles: number;
    duration_minutes: number;
    created_at: string;
    profiles: { name: string } | null;
  }[];
  recentPlans: {
    user_id: string;
    generated_at: string;
    prompt_version: string;
    profiles: { name: string } | null;
  }[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function shortId(id: string) {
  return id.slice(0, 8) + '…';
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function UsersIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function RunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="13" cy="4" r="2" />
      <path d="m6 8 4 2 2 5 3-3 3 3" />
      <path d="m6 18 3-3" />
    </svg>
  );
}

function PlanIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function ActiveIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: number | string;
  sub: string;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5 flex items-start gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${accent}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-900 dark:text-white leading-none mb-1">{value}</p>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{label}</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>
      </div>
    </div>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-xs font-bold flex items-center justify-center flex-shrink-0">
      {initials}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/admin/login'); return; }

      const res = await fetch('/api/admin/stats', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) { setError('Failed to load stats.'); setLoading(false); return; }
      setStats(await res.json());
      setLoading(false);
    }
    load();
  }, [router]);

  if (loading) {
    return (
      <AdminShell>
        <div className="flex items-center justify-center h-full">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </AdminShell>
    );
  }

  if (error) {
    return (
      <AdminShell>
        <div className="flex items-center justify-center h-full text-red-500">{error}</div>
      </AdminShell>
    );
  }

  const statCards = [
    {
      label: 'Total users',
      value: stats!.totalUsers,
      sub: 'with profiles',
      icon: <UsersIcon />,
      accent: 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Total runs',
      value: stats!.totalRuns,
      sub: 'all time',
      icon: <RunIcon />,
      accent: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
    },
    {
      label: 'Plans generated',
      value: stats!.totalPlans,
      sub: 'all time',
      icon: <PlanIcon />,
      accent: 'bg-violet-50 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400',
    },
    {
      label: 'Active users',
      value: stats!.activeUsersThisWeek,
      sub: 'this week',
      icon: <ActiveIcon />,
      accent: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Runs today',
      value: stats!.runsToday,
      sub: 'last 24h',
      icon: <RunIcon />,
      accent: 'bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
    },
    {
      label: 'Plans today',
      value: stats!.plansToday,
      sub: 'last 24h',
      icon: <PlanIcon />,
      accent: 'bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
    },
  ];

  return (
    <AdminShell>
      {/* Page header */}
      <div className="px-8 pt-8 pb-6 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-0.5">Overview</h1>
            <p className="text-sm text-gray-400 dark:text-gray-500">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      <div className="px-8 py-6 space-y-6">

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {statCards.map(s => (
            <StatCard key={s.label} {...s} />
          ))}
        </div>

        {/* Recent activity tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Recent runs */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Recent runs</h2>
              <span className="text-xs text-gray-400 dark:text-gray-500">{stats!.recentRuns.length} entries</span>
            </div>

            {stats!.recentRuns.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-gray-400 dark:text-gray-500">No runs yet.</div>
            ) : (
              <div className="divide-y divide-gray-50 dark:divide-gray-800">
                {/* Table header */}
                <div className="grid grid-cols-[1fr_auto_auto_auto] items-center px-5 py-2.5 gap-4">
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">User</span>
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider text-right">Distance</span>
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider text-right">Duration</span>
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider text-right">When</span>
                </div>
                {stats!.recentRuns.map((run, i) => {
                  const name = run.profiles?.name ?? shortId(run.user_id);
                  return (
                    <div key={i} className="grid grid-cols-[1fr_auto_auto_auto] items-center px-5 py-3 gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={name} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{name}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500">{formatDate(run.date)}</p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 text-right tabular-nums">
                        {run.distance_miles.toFixed(1)} mi
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400 text-right tabular-nums">
                        {run.duration_minutes}m
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500 text-right whitespace-nowrap">
                        {timeAgo(run.created_at)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent plans */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Recent plans</h2>
              <span className="text-xs text-gray-400 dark:text-gray-500">{stats!.recentPlans.length} entries</span>
            </div>

            {stats!.recentPlans.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-gray-400 dark:text-gray-500">No plans yet.</div>
            ) : (
              <div className="divide-y divide-gray-50 dark:divide-gray-800">
                {/* Table header */}
                <div className="grid grid-cols-[1fr_auto_auto] items-center px-5 py-2.5 gap-4">
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">User</span>
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider text-right">Version</span>
                  <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider text-right">When</span>
                </div>
                {stats!.recentPlans.map((plan, i) => {
                  const name = plan.profiles?.name ?? shortId(plan.user_id);
                  return (
                    <div key={i} className="grid grid-cols-[1fr_auto_auto] items-center px-5 py-3 gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={name} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{name}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500">
                            {new Date(plan.generated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 text-right whitespace-nowrap">
                        v{plan.prompt_version}
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500 text-right whitespace-nowrap">
                        {timeAgo(plan.generated_at)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>
    </AdminShell>
  );
}
