'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { createClient } from '@/lib/supabase/client';
import AdminShell from '@/components/AdminShell';

// ─── Types ────────────────────────────────────────────────────────────────────

interface MetricRow {
  id: string;
  route: string;
  method: string;
  status_code: number;
  response_time: number;
  timestamp: string;
  error_message: string | null;
}

interface HourlyBucket {
  hour: string;
  avgResponseTime: number;
  totalRequests: number;
  errorRate: number;
}

interface MetricsData {
  recent: MetricRow[];
  hourly: HourlyBucket[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function statusBadge(code: number) {
  if (code < 300) return 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400';
  if (code < 500) return 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400';
  return 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400';
}

function formatHour(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  return h === 0 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`;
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

// ─── Stat card ────────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent: string;
}) {
  return (
    <div className={`rounded-2xl p-5 border ${accent}`}>
      <p className="text-3xl font-bold mb-1">{value}</p>
      <p className="text-sm font-medium opacity-80">{label}</p>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MetricsDashboard() {
  const router = useRouter();
  const [data, setData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/admin/login'); return; }

      const res = await fetch('/api/admin/metrics', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) { setError('Failed to load metrics.'); setLoading(false); return; }
      setData(await res.json());
      setLoading(false);
    }
    load();
  }, [router]);

  if (loading) {
    return (
      <AdminShell>
        <div className="flex items-center justify-center h-full">
          <div className="w-8 h-8 border-2 border-[#8d0b0b] border-t-transparent rounded-full animate-spin" />
        </div>
      </AdminShell>
    );
  }

  if (error || !data) {
    return (
      <AdminShell>
        <div className="flex items-center justify-center h-full text-red-500">{error || 'No data.'}</div>
      </AdminShell>
    );
  }

  const totalRequests = data.recent.length;
  const errorCount = data.recent.filter(r => r.error_message).length;
  const avgResponseTime = totalRequests > 0
    ? Math.round(data.recent.reduce((s, r) => s + r.response_time, 0) / totalRequests)
    : 0;
  const overallErrorRate = totalRequests > 0
    ? ((errorCount / totalRequests) * 100).toFixed(1)
    : '0.0';

  return (
    <AdminShell>
      {/* Page header */}
      <div className="px-8 pt-8 pb-6 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-0.5">Metrics</h1>
            <p className="text-sm text-gray-400 dark:text-gray-500">Last 100 requests · 24h charts</p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700"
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

        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Requests shown"
            value={totalRequests}
            accent="bg-[#8d0b0b]/5 dark:bg-blue-900/20 border-[#8d0b0b]/10 dark:border-[#8d0b0b]/20 text-blue-900 dark:text-blue-200"
          />
          <MetricCard
            label="Avg response time"
            value={`${avgResponseTime}ms`}
            accent="bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-900/40 text-indigo-900 dark:text-indigo-200"
          />
          <MetricCard
            label="Total errors"
            value={errorCount}
            accent={errorCount > 0
              ? 'bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-900/40 text-red-900 dark:text-red-200'
              : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-200'
            }
          />
          <MetricCard
            label="Error rate"
            value={`${overallErrorRate}%`}
            accent={parseFloat(overallErrorRate) > 5
              ? 'bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-900/40 text-red-900 dark:text-red-200'
              : 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-200'
            }
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Response time */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Response time</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-5">Avg ms per hour — last 24h</p>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data.hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis
                  dataKey="hour"
                  tickFormatter={formatHour}
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  interval={3}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  tickFormatter={v => `${v}ms`}
                />
                <Tooltip
                  contentStyle={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, fontSize: 12, color: '#111827', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                  labelFormatter={(label) => formatHour(String(label))}
                  formatter={(v) => [`${v}ms`, 'Avg response']}
                />
                <Line
                  type="monotone"
                  dataKey="avgResponseTime"
                  stroke="#8d0b0b"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: '#8d0b0b', strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Error rate */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Error rate</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-5">Percentage per hour — last 24h</p>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data.hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis
                  dataKey="hour"
                  tickFormatter={formatHour}
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  interval={3}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  width={36}
                  domain={[0, 100]}
                  tickFormatter={v => `${v}%`}
                />
                <Tooltip
                  contentStyle={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, fontSize: 12, color: '#111827', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                  labelFormatter={(label) => formatHour(String(label))}
                  formatter={(v) => [`${v}%`, 'Error rate']}
                />
                <Legend
                  formatter={() => 'requests/hour'}
                  wrapperStyle={{ fontSize: 11, color: '#9ca3af' }}
                />
                <Line
                  type="monotone"
                  dataKey="errorRate"
                  stroke="#ef4444"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: '#ef4444', strokeWidth: 0 }}
                />
                <Line
                  type="monotone"
                  dataKey="totalRequests"
                  stroke="#e5e7eb"
                  strokeWidth={1.5}
                  dot={false}
                  strokeDasharray="4 3"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent requests table */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Recent requests</h2>
            <span className="text-xs text-gray-400 dark:text-gray-500">{data.recent.length} shown</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-50 dark:border-gray-800">
                  {['Route', 'Method', 'Status', 'Response', 'When', 'Error'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {data.recent.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-gray-400 dark:text-gray-500 text-sm">
                      No requests recorded yet. Hit the /api/log endpoint to generate data.
                    </td>
                  </tr>
                ) : (
                  data.recent.map(row => (
                    <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">{row.route}</td>
                      <td className="px-5 py-3 text-xs text-gray-400 dark:text-gray-500">{row.method}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold font-mono ${statusBadge(row.status_code)}`}>
                          {row.status_code}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-700 dark:text-gray-300 tabular-nums whitespace-nowrap">{row.response_time}ms</td>
                      <td className="px-5 py-3 text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">{timeAgo(row.timestamp)}</td>
                      <td className="px-5 py-3 text-xs text-red-500 dark:text-red-400 max-w-[200px] truncate">
                        {row.error_message ?? <span className="text-gray-300 dark:text-gray-600">—</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </AdminShell>
  );
}
