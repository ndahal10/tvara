'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { UserProfileSchema } from '@/lib/schemas';
import ProtectedRoute from '@/components/ProtectedRoute';
import ThemeToggle from '@/components/ThemeToggle';

// ─── Strava section ───────────────────────────────────────────────────────────

function StravaSection({ userId, onNewRuns }: { userId: string; onNewRuns: () => void }) {
  const [connected, setConnected]     = useState<boolean | null>(null);
  const [lastSynced, setLastSynced]   = useState<string | null>(null);
  const [syncing, setSyncing]         = useState(false);
  const [syncMsg, setSyncMsg]         = useState('');

  useEffect(() => {
    async function fetchStatus() {
      try {
        const supabase = createClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const res = await fetch('/api/strava/status', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        setConnected(data.connected);
        setLastSynced(data.lastSyncedAt);
      } catch {
        setConnected(false);
      }
    }
    fetchStatus();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function handleSync() {
    setSyncing(true);
    setSyncMsg('');
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('No session');
      const res = await fetch('/api/strava/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Sync failed');
      const n = data.imported as number;
      if (n === 0) {
        setSyncMsg('Already up to date');
      } else {
        const runsPart = `${n} new run${n === 1 ? '' : 's'} imported`;
        const suffix = data.planGenerated
          ? ' — plan updated'
          : data.planLimitReached
          ? ' — plan limit reached for today'
          : '';
        setSyncMsg(`${runsPart}${suffix}`);
        onNewRuns();
      }
      setLastSynced(new Date().toISOString());
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Sync failed. Try again.');
    } finally {
      setSyncing(false);
    }
  }

  if (connected === null) return null;

  return (
    <section>
      <SectionLabel number="03" title="Integrations" />
      <div className="mt-6 flex items-start justify-between gap-6">
        <div>
          <p className="text-sm font-semibold text-black dark:text-white tracking-wide">Strava</p>
          <p className="text-xs text-black/40 dark:text-white/40 mt-0.5 tracking-wide">
            {connected
              ? lastSynced
                ? `Last synced ${new Date(lastSynced).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                : 'Connected — never synced'
              : 'Import runs automatically from your Strava account.'}
          </p>
          {syncMsg && (
            <p className="text-xs mt-2 font-semibold tracking-wide text-emerald-600 dark:text-emerald-400">
              {syncMsg}
            </p>
          )}
        </div>

        {connected ? (
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex-shrink-0 border border-black/20 dark:border-white/20 hover:border-[#8d0b0b] disabled:opacity-40 text-black dark:text-white text-[10px] font-bold tracking-widest uppercase px-5 py-2.5 transition-colors"
          >
            {syncing ? 'SYNCING…' : 'SYNC RUNS'}
          </button>
        ) : (
          <a
            href="/api/strava/connect"
            className="flex-shrink-0 border border-black/20 dark:border-white/20 hover:border-[#8d0b0b] text-black dark:text-white text-[10px] font-bold tracking-widest uppercase px-5 py-2.5 transition-colors"
          >
            CONNECT
          </a>
        )}
      </div>
    </section>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

type RunLogRow = {
  id: string;
  date: string;
  distanceMiles: number;
  durationMinutes: number;
  averagePaceMinsPerMile?: number;
  averageHeartRate?: number;
  maxHeartRate?: number;
  cadence?: number;
  notes?: string;
  isCalibration: boolean;
};

// ─── Utilities ────────────────────────────────────────────────────────────────

function formatPace(minsPerMile: number): string {
  const m = Math.floor(minsPerMile);
  const s = Math.round((minsPerMile - m) * 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function formatDuration(mins: number): string {
  const m = Math.floor(mins);
  const s = Math.round((mins - m) * 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function parsePace(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const [minsStr, secsStr] = value.split(':');
  if (secsStr !== undefined) {
    const mins = parseInt(minsStr, 10);
    const secs = parseInt(secsStr, 10);
    if (!isNaN(mins) && !isNaN(secs)) return mins + secs / 60;
  }
  const decimal = parseFloat(value);
  return isNaN(decimal) ? undefined : decimal;
}

function parseDuration(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const [minsStr, secsStr] = value.split(':');
  if (secsStr !== undefined) {
    const mins = parseInt(minsStr, 10);
    const secs = parseInt(secsStr, 10);
    if (!isNaN(mins) && !isNaN(secs) && secs < 60) return mins + secs / 60;
  }
  const decimal = parseFloat(value);
  return isNaN(decimal) ? undefined : decimal;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRow(row: any): RunLogRow {
  return {
    id: row.id,
    date: row.date,
    distanceMiles: row.distance_miles,
    durationMinutes: row.duration_minutes,
    averagePaceMinsPerMile: row.average_pace_mins_per_mile ?? undefined,
    averageHeartRate: row.average_heart_rate ?? undefined,
    maxHeartRate: row.max_heart_rate ?? undefined,
    cadence: row.cadence ?? undefined,
    notes: row.notes ?? undefined,
    isCalibration: row.is_calibration ?? false,
  };
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const inputBase =
  'w-full bg-transparent border-b border-black/20 dark:border-white/20 focus:border-[#8d0b0b] px-0 py-2.5 text-black dark:text-white text-sm outline-none transition-colors duration-200 placeholder-black/25 dark:placeholder-white/20';

const selectBase =
  'w-full bg-white dark:bg-[#181510] border-b border-black/20 dark:border-white/20 focus:border-[#8d0b0b] px-0 py-2.5 text-black dark:text-white text-sm outline-none transition-colors duration-200 appearance-none cursor-pointer';

function inputClass(error?: string) {
  return error ? `${inputBase} !border-b-red-400` : inputBase;
}

function selectClass(error?: string) {
  return error ? `${selectBase} !border-b-red-400` : selectBase;
}

// ─── UI primitives ────────────────────────────────────────────────────────────

function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <label className="text-black/60 dark:text-white/70 text-xs font-semibold tracking-[0.18em] uppercase">
          {label}
        </label>
        {hint && <span className="text-black/30 dark:text-white/30 text-xs tracking-wide">{hint}</span>}
      </div>
      {children}
      {error && <p className="mt-1.5 text-xs text-red-500 dark:text-red-400 tracking-wide">{error}</p>}
    </div>
  );
}

function SectionLabel({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-4 py-2">
      <span className="text-[#8d0b0b] text-xs font-bold tracking-[0.3em]">{number}</span>
      <span className="flex-1 h-px bg-black/10 dark:bg-white/10" />
      <span className="text-black/40 dark:text-white/40 text-xs font-semibold tracking-[0.25em] uppercase">{title}</span>
    </div>
  );
}

// ─── Run edit form ────────────────────────────────────────────────────────────

interface RunFormFields {
  date: string;
  distanceMiles: string;
  durationMinutes: string;
  averagePaceMinsPerMile: string;
  averageHeartRate: string;
  maxHeartRate: string;
  cadence: string;
  notes: string;
}

function runToForm(run: RunLogRow): RunFormFields {
  return {
    date: run.date,
    distanceMiles: String(run.distanceMiles),
    durationMinutes: formatDuration(run.durationMinutes),
    averagePaceMinsPerMile: run.averagePaceMinsPerMile != null ? formatPace(run.averagePaceMinsPerMile) : '',
    averageHeartRate: run.averageHeartRate != null ? String(run.averageHeartRate) : '',
    maxHeartRate: run.maxHeartRate != null ? String(run.maxHeartRate) : '',
    cadence: run.cadence != null ? String(run.cadence) : '',
    notes: run.notes ?? '',
  };
}

function RunEditForm({ run, onSave, onCancel }: {
  run: RunLogRow;
  onSave: (updated: RunLogRow) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<RunFormFields>(runToForm(run));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function setField(field: keyof RunFormFields, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
    setFieldErrors(prev => ({ ...prev, [field]: '' }));
  }

  async function handleSave() {
    setError('');
    setFieldErrors({});

    const distanceMiles = parseFloat(form.distanceMiles);
    const durationMinutes = parseDuration(form.durationMinutes);
    const errs: Record<string, string> = {};
    if (!form.date) errs.date = 'Required';
    if (isNaN(distanceMiles) || distanceMiles <= 0) errs.distanceMiles = 'Required';
    if (!durationMinutes || durationMinutes <= 0) errs.durationMinutes = 'Required';
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }

    const averagePaceMinsPerMile = parsePace(form.averagePaceMinsPerMile);
    const averageHeartRate = form.averageHeartRate ? parseInt(form.averageHeartRate, 10) : undefined;
    const maxHeartRate = form.maxHeartRate ? parseInt(form.maxHeartRate, 10) : undefined;
    const cadence = form.cadence ? parseInt(form.cadence, 10) : undefined;
    const notes = form.notes.trim() || undefined;

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: dbError } = await supabase
        .from('run_logs')
        .update({
          date: form.date,
          distance_miles: distanceMiles,
          duration_minutes: durationMinutes,
          average_pace_mins_per_mile: averagePaceMinsPerMile ?? null,
          average_heart_rate: averageHeartRate ?? null,
          max_heart_rate: maxHeartRate ?? null,
          cadence: cadence ?? null,
          notes: notes ?? null,
        })
        .eq('id', run.id);

      if (dbError) throw dbError;

      onSave({ ...run, date: form.date, distanceMiles, durationMinutes: durationMinutes!, averagePaceMinsPerMile, averageHeartRate, maxHeartRate, cadence, notes });
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-3 pt-4 border-t border-black/10 dark:border-white/10 space-y-5">
      {error && (
        <p className="text-xs text-red-500 dark:text-red-400 tracking-wide">{error}</p>
      )}

      <Field label="Date" error={fieldErrors.date}>
        <input type="date" value={form.date}
          onChange={e => setField('date', e.target.value)}
          className={inputClass(fieldErrors.date)} />
      </Field>

      <div className="grid grid-cols-2 gap-6">
        <Field label="Distance" hint="miles" error={fieldErrors.distanceMiles}>
          <input type="number" step="0.01" min="0.01" placeholder="3.1"
            value={form.distanceMiles} onChange={e => setField('distanceMiles', e.target.value)}
            className={inputClass(fieldErrors.distanceMiles)} />
        </Field>
        <Field label="Duration" hint="mm:ss" error={fieldErrors.durationMinutes}>
          <input type="text" placeholder="28:30"
            value={form.durationMinutes} onChange={e => setField('durationMinutes', e.target.value)}
            className={inputClass(fieldErrors.durationMinutes)} />
        </Field>
      </div>

      <Field label="Avg pace" hint="mm:ss per mile" error={fieldErrors.averagePaceMinsPerMile}>
        <input type="text" placeholder="8:30"
          value={form.averagePaceMinsPerMile} onChange={e => setField('averagePaceMinsPerMile', e.target.value)}
          className={inputClass(fieldErrors.averagePaceMinsPerMile)} />
      </Field>

      <div className="grid grid-cols-3 gap-4">
        <Field label="Avg HR" hint="Optional">
          <input type="number" min="1" placeholder="145"
            value={form.averageHeartRate} onChange={e => setField('averageHeartRate', e.target.value)}
            className={inputClass()} />
        </Field>
        <Field label="Max HR" hint="Optional">
          <input type="number" min="1" placeholder="172"
            value={form.maxHeartRate} onChange={e => setField('maxHeartRate', e.target.value)}
            className={inputClass()} />
        </Field>
        <Field label="Cadence" hint="Optional">
          <input type="number" min="1" placeholder="176"
            value={form.cadence} onChange={e => setField('cadence', e.target.value)}
            className={inputClass()} />
        </Field>
      </div>

      <Field label="Notes" hint="Optional">
        <textarea rows={2} placeholder="How did it feel?"
          value={form.notes} onChange={e => setField('notes', e.target.value)}
          className={`${inputClass()} resize-none`} />
      </Field>

      <div className="flex gap-3 pt-1">
        <button onClick={handleSave} disabled={saving}
          className="bg-[#8d0b0b] hover:bg-[#6b0808] disabled:opacity-40 text-white text-xs font-bold tracking-widest uppercase px-6 py-2.5 transition-colors">
          {saving ? 'SAVING…' : 'SAVE'}
        </button>
        <button onClick={onCancel} disabled={saving}
          className="border border-black/15 dark:border-white/15 hover:border-black/30 dark:hover:border-white/30 text-black dark:text-white text-xs font-bold tracking-widest uppercase px-6 py-2.5 transition-colors">
          CANCEL
        </button>
      </div>
    </div>
  );
}

// ─── Run row ──────────────────────────────────────────────────────────────────

function RunRow({ run, onUpdated, onDeleted }: {
  run: RunLogRow;
  onUpdated: (updated: RunLogRow) => void;
  onDeleted: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm('Delete this run? This cannot be undone.')) return;
    setDeleting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('run_logs').delete().eq('id', run.id);
      if (error) throw error;
      onDeleted(run.id);
    } catch {
      alert('Failed to delete. Please try again.');
      setDeleting(false);
    }
  }

  return (
    <div className="py-4 border-b border-black/[0.06] dark:border-white/[0.06] last:border-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-bold text-black/50 dark:text-white/50 tracking-widest uppercase">
              {new Date(run.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
            {run.isCalibration && (
              <span className="text-[10px] font-bold text-[#8d0b0b] tracking-widest uppercase border border-[#8d0b0b]/30 px-1.5 py-0.5">
                calibration
              </span>
            )}
          </div>
          <div className="flex items-baseline gap-4 mt-1 flex-wrap">
            <span className="text-black dark:text-white font-display text-xl leading-none">
              {run.distanceMiles} <span className="text-sm font-sans text-black/40 dark:text-white/40">mi</span>
            </span>
            <span className="text-sm text-black/50 dark:text-white/50">{formatDuration(run.durationMinutes)}</span>
            {run.averagePaceMinsPerMile != null && (
              <span className="text-sm text-black/50 dark:text-white/50">{formatPace(run.averagePaceMinsPerMile)} /mi</span>
            )}
            {run.averageHeartRate != null && (
              <span className="text-sm text-black/50 dark:text-white/50">{run.averageHeartRate} bpm</span>
            )}
          </div>
          {run.notes && (
            <p className="text-xs text-black/35 dark:text-white/35 mt-1.5 leading-snug line-clamp-2">{run.notes}</p>
          )}
        </div>
        <div className="flex items-center gap-4 flex-shrink-0 pt-0.5">
          <button onClick={() => setEditing(v => !v)}
            className="text-[10px] font-bold text-black/40 dark:text-white/40 hover:text-[#8d0b0b] uppercase tracking-[0.2em] transition-colors">
            {editing ? 'Close' : 'Edit'}
          </button>
          <button onClick={handleDelete} disabled={deleting}
            className="text-[10px] font-bold text-black/30 dark:text-white/30 hover:text-red-500 uppercase tracking-[0.2em] transition-colors disabled:opacity-40">
            {deleting ? '…' : 'Delete'}
          </button>
        </div>
      </div>

      {editing && (
        <RunEditForm
          run={run}
          onSave={updated => { onUpdated(updated); setEditing(false); }}
          onCancel={() => setEditing(false)}
        />
      )}
    </div>
  );
}

// ─── Profile form fields ──────────────────────────────────────────────────────

interface ProfileFormFields {
  name: string;
  age: string;
  heightFt: string;
  heightIn: string;
  weightLbs: string;
  raceGoalDistance: string;
  preferredRunTime: string;
  terrainPreference: string;
}

// ─── Main page component ──────────────────────────────────────────────────────

function ProfilePage() {
  const { user } = useAuth();

  const [profileForm, setProfileForm] = useState<ProfileFormFields>({
    name: '', age: '', heightFt: '', heightIn: '0', weightLbs: '', raceGoalDistance: 'none',
    preferredRunTime: '', terrainPreference: '',
  });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [runs, setRuns] = useState<RunLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    if (!user) return;
    async function load() {
      try {
        const supabase = createClient();
        const [profileRes, logsRes] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', user!.id).single(),
          supabase.from('run_logs').select('*').eq('user_id', user!.id).order('date', { ascending: false }),
        ]);

        if (profileRes.data) {
          const p = profileRes.data;
          const totalIn: number | null = p.height_inches ?? null;
          setProfileForm({
            name: p.name ?? '',
            age: String(p.age ?? ''),
            heightFt: totalIn != null ? String(Math.floor(totalIn / 12)) : '',
            heightIn: totalIn != null ? String(totalIn % 12) : '0',
            weightLbs: String(p.weight_lbs ?? ''),
            raceGoalDistance: p.race_goal_distance ?? 'none',
            preferredRunTime: p.preferred_run_time ?? '',
            terrainPreference: p.terrain_preference ?? '',
          });
        }

        setRuns((logsRes.data ?? []).map(mapRow));
      } catch {
        setFetchError('Failed to load your profile. Please refresh.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  function setProfileField(field: keyof ProfileFormFields, value: string) {
    setProfileForm(prev => ({ ...prev, [field]: value }));
    setProfileErrors(prev => ({ ...prev, [field]: '' }));
    setProfileSaved(false);
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setProfileError('');
    setProfileErrors({});
    setProfileSaved(false);

    const heightFt = parseInt(profileForm.heightFt, 10);
    const heightIn = parseInt(profileForm.heightIn, 10);
    const heightInches = profileForm.heightFt ? heightFt * 12 + (isNaN(heightIn) ? 0 : heightIn) : undefined;

    const partial = UserProfileSchema.pick({ name: true, age: true, weightLbs: true, raceGoalDistance: true, preferredRunTime: true, terrainPreference: true })
      .extend({ heightInches: UserProfileSchema.shape.heightInches })
      .safeParse({
        name: profileForm.name,
        age: parseInt(profileForm.age, 10),
        weightLbs: parseFloat(profileForm.weightLbs),
        raceGoalDistance: profileForm.raceGoalDistance || undefined,
        heightInches,
        preferredRunTime: profileForm.preferredRunTime || undefined,
        terrainPreference: profileForm.terrainPreference || undefined,
      });

    if (!partial.success) {
      const errors: Record<string, string> = {};
      partial.error.issues.forEach(issue => { errors[String(issue.path[0])] = issue.message; });
      setProfileErrors(errors);
      return;
    }

    setProfileSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from('profiles').update({
        name: partial.data.name,
        age: partial.data.age,
        height_inches: partial.data.heightInches ?? null,
        weight_lbs: partial.data.weightLbs,
        race_goal_distance: partial.data.raceGoalDistance ?? null,
        preferred_run_time: partial.data.preferredRunTime ?? null,
        terrain_preference: partial.data.terrainPreference ?? null,
      }).eq('id', user!.id);
      if (error) throw error;
      setProfileSaved(true);
    } catch {
      setProfileError('Failed to save. Please try again.');
    } finally {
      setProfileSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#181510] flex items-center justify-center">
        <span className="text-black/30 dark:text-white/30 text-xs font-bold tracking-[0.3em] uppercase">Loading…</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#181510] transition-colors duration-300">

      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-5 border-b border-black/[0.07] dark:border-white/[0.07]">
        <Link href="/dashboard" className="flex items-center gap-2 text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 3L5 8l5 5" />
          </svg>
          <span className="text-[11px] font-bold tracking-[0.15em] uppercase">Dashboard</span>
        </Link>
        <span className="text-black dark:text-white text-sm font-bold tracking-[0.2em] uppercase">Profile</span>
        <ThemeToggle />
      </nav>

      <div className="max-w-2xl mx-auto px-8 pb-24 space-y-16">

        {/* Header */}
        <div>
          <h1 className="font-display text-black dark:text-white text-[clamp(56px,10vw,88px)] leading-none uppercase tracking-tight">
            YOUR<br /><span className="text-[#8d0b0b]">PROFILE.</span>
          </h1>
        </div>

        {fetchError && (
          <div className="px-5 py-3 border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-sm tracking-wide">
            {fetchError}
          </div>
        )}

        {/* ── 01 Profile edit ───────────────────────────────────────────── */}
        <section>
          <form onSubmit={handleProfileSave} className="space-y-10">
            <SectionLabel number="01" title="About you" />

            {profileError && (
              <div className="px-5 py-3 border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-sm tracking-wide">
                {profileError}
              </div>
            )}

            <Field label="Name" error={profileErrors.name}>
              <input type="text" placeholder="Your name" required
                value={profileForm.name}
                onChange={e => setProfileField('name', e.target.value)}
                className={inputClass(profileErrors.name)} />
            </Field>

            <div className="grid grid-cols-2 gap-8">
              <Field label="Age" error={profileErrors.age}>
                <input type="number" min="13" max="100" placeholder="28" required
                  value={profileForm.age}
                  onChange={e => setProfileField('age', e.target.value)}
                  className={inputClass(profileErrors.age)} />
              </Field>
              <Field label="Weight" hint="lbs" error={profileErrors.weightLbs}>
                <input type="number" step="0.1" min="1" placeholder="155" required
                  value={profileForm.weightLbs}
                  onChange={e => setProfileField('weightLbs', e.target.value)}
                  className={inputClass(profileErrors.weightLbs)} />
              </Field>
            </div>

            <Field label="Height" hint="Optional" error={profileErrors.heightInches}>
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <input type="number" min="3" max="8" placeholder="5"
                    value={profileForm.heightFt}
                    onChange={e => setProfileField('heightFt', e.target.value)}
                    className={inputClass()} />
                  <span className="absolute right-0 bottom-2.5 text-black/30 dark:text-white/30 text-xs">ft</span>
                </div>
                <div className="relative">
                  <input type="number" min="0" max="11" placeholder="10"
                    value={profileForm.heightIn}
                    onChange={e => setProfileField('heightIn', e.target.value)}
                    className={inputClass()} />
                  <span className="absolute right-0 bottom-2.5 text-black/30 dark:text-white/30 text-xs">in</span>
                </div>
              </div>
            </Field>

            <Field label="Race goal" error={profileErrors.raceGoalDistance}>
              <select value={profileForm.raceGoalDistance}
                onChange={e => setProfileField('raceGoalDistance', e.target.value)}
                className={selectClass(profileErrors.raceGoalDistance)}>
                <option value="none" className="bg-white dark:bg-[#181510]">No specific race goal</option>
                <option value="5k" className="bg-white dark:bg-[#181510]">5K</option>
                <option value="10k" className="bg-white dark:bg-[#181510]">10K</option>
                <option value="half_marathon" className="bg-white dark:bg-[#181510]">Half marathon</option>
                <option value="marathon" className="bg-white dark:bg-[#181510]">Marathon</option>
                <option value="ultra" className="bg-white dark:bg-[#181510]">Ultra</option>
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-8">
              <Field label="Preferred run time" hint="Optional">
                <select value={profileForm.preferredRunTime}
                  onChange={e => setProfileField('preferredRunTime', e.target.value)}
                  className={selectClass()}>
                  <option value="" className="bg-white dark:bg-[#181510]">No preference</option>
                  <option value="morning" className="bg-white dark:bg-[#181510]">Morning</option>
                  <option value="afternoon" className="bg-white dark:bg-[#181510]">Afternoon</option>
                  <option value="evening" className="bg-white dark:bg-[#181510]">Evening</option>
                  <option value="flexible" className="bg-white dark:bg-[#181510]">Flexible</option>
                </select>
              </Field>

              <Field label="Terrain" hint="Optional">
                <select value={profileForm.terrainPreference}
                  onChange={e => setProfileField('terrainPreference', e.target.value)}
                  className={selectClass()}>
                  <option value="" className="bg-white dark:bg-[#181510]">No preference</option>
                  <option value="road" className="bg-white dark:bg-[#181510]">Road</option>
                  <option value="trail" className="bg-white dark:bg-[#181510]">Trail</option>
                  <option value="treadmill" className="bg-white dark:bg-[#181510]">Treadmill</option>
                  <option value="mixed" className="bg-white dark:bg-[#181510]">Mixed</option>
                </select>
              </Field>
            </div>

            <div className="flex items-center gap-6 pt-2">
              <button type="submit" disabled={profileSaving}
                className="bg-[#8d0b0b] hover:bg-[#6b0808] disabled:opacity-40 text-white font-display text-xl tracking-widest uppercase py-3 px-10 transition-colors duration-200">
                {profileSaving ? 'SAVING…' : 'SAVE'}
              </button>
              {profileSaved && (
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tracking-widest uppercase">
                  Saved
                </span>
              )}
            </div>
          </form>
        </section>

        {/* ── 02 Run log ────────────────────────────────────────────────── */}
        <section>
          <SectionLabel number="02" title={`Your runs (${runs.length})`} />

          <div className="mt-6">
            {runs.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-black/40 dark:text-white/40 text-sm tracking-wide mb-4">No runs logged yet.</p>
                <Link href="/log"
                  className="text-[10px] font-bold text-[#8d0b0b] hover:text-[#6b0808] uppercase tracking-[0.25em] transition-colors">
                  Log your first run →
                </Link>
              </div>
            ) : (
              <div>
                {runs.map(run => (
                  <RunRow
                    key={run.id}
                    run={run}
                    onUpdated={updated => setRuns(prev => prev.map(r => r.id === updated.id ? updated : r))}
                    onDeleted={id => setRuns(prev => prev.filter(r => r.id !== id))}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── 03 Integrations ──────────────────────────────────────────── */}
        <StravaSection
          userId={user!.id}
          onNewRuns={async () => {
            const supabase = createClient();
            const { data } = await supabase
              .from('run_logs')
              .select('*')
              .eq('user_id', user!.id)
              .order('date', { ascending: false });
            setRuns((data ?? []).map(mapRow));
          }}
        />

      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProfilePageRoute() {
  return (
    <ProtectedRoute>
      <ProfilePage />
    </ProtectedRoute>
  );
}
