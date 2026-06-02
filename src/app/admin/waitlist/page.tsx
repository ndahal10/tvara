'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import AdminShell from '@/components/AdminShell';

// ─── Types ────────────────────────────────────────────────────────────────────

type WaitlistStatus = 'pending' | 'approved' | 'rejected';

interface Entry {
  id: string;
  name: string;
  email: string;
  reason: string;
  status: WaitlistStatus;
  created_at: string;
  approved_at: string | null;
}

type Tab = 'pending' | 'approved' | 'rejected' | 'all';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const STATUS_STYLES: Record<WaitlistStatus, string> = {
  pending:  'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  approved: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  rejected: 'bg-red-500/15 text-red-500 dark:text-red-400',
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function WaitlistPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [tab, setTab] = useState<Tab>('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (cancelled) return;
      if (!session) { setError('Not authenticated'); setLoading(false); return; }

      const url = tab === 'all' ? '/api/admin/waitlist' : `/api/admin/waitlist?status=${tab}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${session.access_token}` } });

      if (cancelled) return;
      if (!res.ok) { setError('Failed to load entries'); setLoading(false); return; }

      const body = await res.json();
      setEntries(body.entries ?? []);
      setLoading(false);
    }

    void load();
    return () => { cancelled = true; };
  }, [tab]);

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    setActionLoading(id + action);

    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const res = await fetch(`/api/admin/waitlist/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ action }),
    });

    setActionLoading(null);

    if (res.ok) {
      // Optimistically remove from list if filtered view, or update status
      setEntries((prev) =>
        tab === 'all'
          ? prev.map((e) =>
              e.id === id
                ? { ...e, status: action === 'approve' ? 'approved' : 'rejected' }
                : e
            )
          : prev.filter((e) => e.id !== id)
      );
    } else {
      setError('Action failed — try again.');
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'pending',  label: 'Pending'  },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
    { key: 'all',      label: 'All'      },
  ];

  return (
    <AdminShell>
      <div className="p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-slate-100 text-2xl font-bold tracking-tight">Waitlist</h1>
          <p className="text-slate-400 text-sm mt-1">Review and approve access requests.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-slate-800/50 rounded-xl p-1 w-fit">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                tab === key
                  ? 'bg-[#8d0b0b] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
              Loading…
            </div>
          ) : entries.length === 0 ? (
            <div className="flex items-center justify-center py-20 text-slate-500 text-sm">
              No {tab === 'all' ? '' : tab} entries.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-5 py-3 text-slate-500 font-semibold text-xs tracking-wider uppercase">Name</th>
                  <th className="text-left px-5 py-3 text-slate-500 font-semibold text-xs tracking-wider uppercase">Email</th>
                  <th className="text-left px-5 py-3 text-slate-500 font-semibold text-xs tracking-wider uppercase hidden lg:table-cell">Reason</th>
                  <th className="text-left px-5 py-3 text-slate-500 font-semibold text-xs tracking-wider uppercase">Status</th>
                  <th className="text-left px-5 py-3 text-slate-500 font-semibold text-xs tracking-wider uppercase">Submitted</th>
                  <th className="text-right px-5 py-3 text-slate-500 font-semibold text-xs tracking-wider uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, i) => (
                  <tr
                    key={entry.id}
                    className={`border-b border-slate-800/60 last:border-0 ${
                      i % 2 === 0 ? '' : 'bg-slate-800/20'
                    }`}
                  >
                    <td className="px-5 py-4 text-slate-200 font-medium">{entry.name}</td>
                    <td className="px-5 py-4 text-slate-400 font-mono text-xs">{entry.email}</td>
                    <td className="px-5 py-4 text-slate-500 max-w-xs hidden lg:table-cell">
                      <span className="line-clamp-2 leading-snug">{entry.reason}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLES[entry.status]}`}>
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-500 text-xs whitespace-nowrap">
                      {timeAgo(entry.created_at)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {entry.status !== 'approved' && (
                          <button
                            onClick={() => handleAction(entry.id, 'approve')}
                            disabled={actionLoading === entry.id + 'approve'}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
                          >
                            {actionLoading === entry.id + 'approve' ? '…' : 'Approve'}
                          </button>
                        )}
                        {entry.status !== 'rejected' && (
                          <button
                            onClick={() => handleAction(entry.id, 'reject')}
                            disabled={actionLoading === entry.id + 'reject'}
                            className="px-3 py-1 rounded-lg bg-slate-700 hover:bg-red-600 disabled:opacity-40 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
                          >
                            {actionLoading === entry.id + 'reject' ? '…' : 'Reject'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </AdminShell>
  );
}
