'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RunLogSchema } from '@/lib/schemas';
import type { TrainingPlan } from '@/lib/schemas';
import ProtectedRoute from '@/components/ProtectedRoute';
import ThemeToggle from '@/components/ThemeToggle';

// ─── Utilities ────────────────────────────────────────────────────────────────

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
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

function parseReasoning(text: string): string[] | null {
  const lines = text.split('\n').map(l => l.replace(/^[•\-]\s*/, '').trim()).filter(Boolean);
  return lines.length > 1 ? lines : null;
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const DAY_NAMES     = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const DAY_NAMES_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const TYPE_BG: Record<string, string> = {
  easy:          'bg-emerald-500',
  tempo:         'bg-orange-500',
  long:          'bg-[#8d0b0b]',
  interval:      'bg-violet-500',
  rest:          'bg-black/10 dark:bg-white/10',
  'cross-train': 'bg-teal-500',
};

const TYPE_COLOR: Record<string, string> = {
  easy:          'text-emerald-500',
  tempo:         'text-orange-500',
  long:          'text-[#8d0b0b]',
  interval:      'text-violet-500',
  rest:          'text-black/30 dark:text-white/30',
  'cross-train': 'text-teal-500',
};

const todayDow = (() => { const d = new Date().getDay(); return d === 0 ? 7 : d; })();

const inputBase =
  'w-full bg-transparent border-b border-black/20 dark:border-white/20 focus:border-[#8d0b0b] px-0 py-2.5 text-black dark:text-white text-sm outline-none transition-colors duration-200 placeholder-black/25 dark:placeholder-white/20';

function inputClass(error?: string) {
  return error ? `${inputBase} !border-b-red-400` : inputBase;
}

// ─── UI primitives ────────────────────────────────────────────────────────────

function Field({
  label, hint, error, children,
}: {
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

function Nav({ right }: { right?: React.ReactNode }) {
  return (
    <nav className="flex items-center justify-between px-8 py-5 border-b border-black/[0.07] dark:border-white/[0.07]">
      <Link href="/dashboard" className="flex items-center gap-2 text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white transition-colors">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 3L5 8l5 5" />
        </svg>
        <span className="text-[11px] font-bold tracking-[0.15em] uppercase">Dashboard</span>
      </Link>
      <span className="text-black dark:text-white text-sm font-bold tracking-[0.2em] uppercase">Log Run</span>
      <div className="flex items-center gap-4">
        {right}
        <ThemeToggle />
      </div>
    </nav>
  );
}

// ─── Plan view (shown after successful submission) ────────────────────────────

const FEELING_LABELS: Record<number, string> = {
  1: 'Too hard', 2: 'A bit much', 3: 'Just right', 4: 'Could do more', 5: 'Too easy',
};

function FeedbackWidget({ session }: { session: { access_token: string } }) {
  const [rating, setRating] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit() {
    if (!rating) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ rating, notes: notes.trim() || undefined }),
      });
      if (!res.ok) throw new Error();
      setSubmitted(true);
    } catch {
      setError('Failed to save feedback — please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (submitted) {
    return (
      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tracking-widest uppercase">
        Thanks for the feedback
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-[0.25em]">
        How does this plan feel?
      </p>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(rating === n ? null : n)}
            title={FEELING_LABELS[n]}
            className={`flex-1 py-2.5 text-sm font-bold border transition-colors ${
              rating === n
                ? 'border-[#8d0b0b] bg-[#8d0b0b]/10 text-[#8d0b0b]'
                : 'border-black/10 dark:border-white/10 text-black/40 dark:text-white/40 hover:border-black/30 dark:hover:border-white/30'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      {rating && (
        <p className="text-[10px] text-black/40 dark:text-white/40 tracking-wide">{FEELING_LABELS[rating]}</p>
      )}
      {rating && (
        <>
          <textarea
            rows={2}
            placeholder="Anything specific? (optional)"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            maxLength={500}
            className="w-full bg-transparent border-b border-black/20 dark:border-white/20 focus:border-[#8d0b0b] px-0 py-2.5 text-black dark:text-white text-sm outline-none transition-colors placeholder-black/25 dark:placeholder-white/20 resize-none"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="text-[10px] font-bold text-[#8d0b0b] hover:text-[#6b0808] disabled:opacity-40 uppercase tracking-[0.2em] transition-colors"
          >
            {saving ? 'Saving…' : 'Submit feedback'}
          </button>
        </>
      )}
      {error && <p className="text-xs text-red-500 dark:text-red-400 tracking-wide">{error}</p>}
    </div>
  );
}

function PlanView({ plan, remaining, session, onReset }: { plan: TrainingPlan; remaining: number | null; session: { access_token: string }; onReset: () => void }) {
  const [expanded, setExpanded] = useState(false);

  const totalMiles = plan.weeklyPlan.filter(r => r.distanceMiles != null).reduce((s, r) => s + (r.distanceMiles ?? 0), 0);
  const runDays    = plan.weeklyPlan.filter(r => r.type !== 'rest').length;

  return (
    <div className="min-h-screen bg-white dark:bg-[#181510] transition-colors duration-300">
      <Nav right={remaining !== null ? (
        <span className="text-[10px] font-semibold text-black/30 dark:text-white/30 uppercase tracking-[0.2em]">
          {remaining} generation{remaining !== 1 ? 's' : ''} left today
        </span>
      ) : undefined} />

      <div className="max-w-2xl mx-auto px-8 pb-24 space-y-10">

        {/* Heading */}
        <div>
          <h1 className="font-display text-black dark:text-white text-[clamp(56px,10vw,88px)] leading-none uppercase tracking-tight">
            YOUR<br /><span className="text-[#8d0b0b]">PLAN.</span>
          </h1>
          <p className="text-black/40 dark:text-white/40 text-sm font-medium tracking-wide mt-3">
            {new Date(plan.generatedAt).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Week summary strip */}
        <div className="border border-black/[0.07] dark:border-white/[0.07] p-5">
          <div className="grid grid-cols-7 gap-1.5 mb-5">
            {plan.weeklyPlan.map((run) => {
              const isToday = run.dayOfWeek === todayDow;
              const isRest  = run.type === 'rest';
              return (
                <div key={run.dayOfWeek} className={`flex flex-col items-center py-3 px-1 border transition-colors ${
                  isToday ? 'border-[#8d0b0b] bg-[#8d0b0b]/5' : 'border-black/[0.07] dark:border-white/[0.07]'
                }`}>
                  <span className={`text-[9px] font-bold tracking-widest ${isToday ? 'text-[#8d0b0b]' : 'text-black/40 dark:text-white/40'}`}>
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
          <div className="flex gap-8 pt-4 border-t border-black/[0.06] dark:border-white/[0.06]">
            <div>
              <p className="font-display text-black dark:text-white text-2xl leading-none">{totalMiles.toFixed(1)}</p>
              <p className="text-[10px] text-black/40 dark:text-white/40 uppercase tracking-[0.2em] mt-1">total miles</p>
            </div>
            <div>
              <p className="font-display text-black dark:text-white text-2xl leading-none">{runDays}</p>
              <p className="text-[10px] text-black/40 dark:text-white/40 uppercase tracking-[0.2em] mt-1">active days</p>
            </div>
          </div>
        </div>

        {/* Day breakdown */}
        <div className="space-y-0">
          <p className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-[0.25em] mb-4">Day breakdown</p>
          {plan.weeklyPlan.map((run, i) => (
            <div key={run.dayOfWeek} className={`flex gap-4 items-start py-3.5 ${i < plan.weeklyPlan.length - 1 ? 'border-b border-black/[0.06] dark:border-white/[0.06]' : ''}`}>
              <span className="text-[10px] font-bold text-black/30 dark:text-white/30 w-10 flex-shrink-0 mt-0.5 tracking-wider uppercase">
                {DAY_NAMES_FULL[run.dayOfWeek - 1].slice(0, 3)}
              </span>
              <div className={`mt-1.5 w-0.5 h-3 flex-shrink-0 ${TYPE_BG[run.type] ?? 'bg-gray-400'}`} />
              <p className="text-sm text-black/70 dark:text-white/70 leading-snug flex-1 text-pretty">
                {run.description}
              </p>
              {run.distanceMiles != null && run.type !== 'rest' && (
                <span className="text-xs font-semibold text-black/40 dark:text-white/40 flex-shrink-0">{run.distanceMiles} mi</span>
              )}
            </div>
          ))}
        </div>

        {/* Why this plan — collapsible */}
        <div>
          <button
            onClick={() => setExpanded(v => !v)}
            className="flex items-center gap-2 text-[10px] font-bold text-black/30 dark:text-white/30 uppercase tracking-[0.2em] hover:text-black/60 dark:hover:text-white/60 transition-colors"
          >
            <span>{expanded ? '▲' : '▼'}</span> Why this plan?
          </button>
          {expanded && (
            <div className="mt-4 pt-4 border-t border-black/[0.06] dark:border-white/[0.06]">
              {(() => {
                const bullets = parseReasoning(plan.reasoning);
                return bullets ? (
                  <ul className="space-y-2.5">
                    {bullets.map((line, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-1.5 w-1 h-1 rounded-full bg-[#8d0b0b] flex-shrink-0" />
                        <span className="text-sm text-black/60 dark:text-white/60 leading-snug">{line}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-black/60 dark:text-white/60 leading-relaxed">{plan.reasoning}</p>
                );
              })()}
            </div>
          )}
        </div>

        {/* Feedback */}
        <FeedbackWidget session={session} />

        {/* CTAs */}
        <div className="flex flex-col gap-3 pt-2">
          <Link href="/dashboard"
            className="w-full bg-[#8d0b0b] hover:bg-[#6b0808] text-white font-display text-xl tracking-widest uppercase py-4 text-center transition-colors">
            VIEW DASHBOARD
          </Link>
          <button onClick={onReset}
            className="w-full border border-black/15 dark:border-white/15 hover:border-black/30 dark:hover:border-white/30 text-black dark:text-white text-xs font-bold tracking-widest uppercase py-4 transition-colors">
            LOG ANOTHER RUN
          </button>
        </div>

      </div>
    </div>
  );
}

// ─── Form ─────────────────────────────────────────────────────────────────────

interface FormFields {
  date: string;
  distanceMiles: string;
  durationMinutes: string;
  averagePaceMinsPerMile: string;
  averageHeartRate: string;
  maxHeartRate: string;
  cadence: string;
  notes: string;
  energyLevel: string;
}

const EMPTY_FORM: FormFields = {
  date: todayString(),
  distanceMiles: '',
  durationMinutes: '',
  averagePaceMinsPerMile: '',
  averageHeartRate: '',
  maxHeartRate: '',
  cadence: '',
  notes: '',
  energyLevel: '',
};

type RateLimitError = { kind: 'burst' } | { kind: 'daily'; resetsIn: number };

function LogForm() {
  const searchParams       = useSearchParams();
  const isCalibration      = searchParams.get('calibration') === 'true';
  const prefilledDistance  = searchParams.get('distance') ?? '';

  const [form, setForm]               = useState<FormFields>({ ...EMPTY_FORM, distanceMiles: prefilledDistance });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting]   = useState(false);
  const [apiError, setApiError]       = useState('');
  const [rateLimit, setRateLimit]     = useState<RateLimitError | null>(null);
  const [plan, setPlan]               = useState<TrainingPlan | null>(null);
  const [remaining, setRemaining]     = useState<number | null>(null);
  const [session, setSession]         = useState<{ access_token: string } | null>(null);

  useEffect(() => {
    if (prefilledDistance) setForm(prev => ({ ...prev, distanceMiles: prefilledDistance }));
  }, [prefilledDistance]);

  function setField(field: keyof FormFields, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
    setFieldErrors(prev => ({ ...prev, [field]: '' }));
  }

  function handleReset() {
    setPlan(null); setRemaining(null);
    setForm({ ...EMPTY_FORM, date: todayString() });
    setFieldErrors({}); setApiError(''); setRateLimit(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError(''); setRateLimit(null); setFieldErrors({});

    const payload = {
      date: form.date,
      distanceMiles: parseFloat(form.distanceMiles),
      durationMinutes: parseDuration(form.durationMinutes),
      ...(form.averagePaceMinsPerMile && { averagePaceMinsPerMile: parsePace(form.averagePaceMinsPerMile) }),
      ...(form.averageHeartRate       && { averageHeartRate: parseInt(form.averageHeartRate, 10) }),
      ...(form.maxHeartRate           && { maxHeartRate: parseInt(form.maxHeartRate, 10) }),
      ...(form.cadence                && { cadence: parseInt(form.cadence, 10) }),
      ...(form.notes                  && { notes: form.notes }),
      ...(form.energyLevel            && { energyLevel: parseInt(form.energyLevel, 10) }),
    };

    const result = RunLogSchema.safeParse(payload);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach(issue => { errors[String(issue.path[0])] = issue.message; });
      setFieldErrors(errors);
      return;
    }

    const supabase = createClient();
    const { data: { session: authSession } } = await supabase.auth.getSession();
    if (!authSession) { setApiError('You must be signed in to log a run.'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authSession.access_token}` },
        body: JSON.stringify({ ...result.data, ...(isCalibration && { isCalibration: true }) }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 422 && data.issues) {
          const errors: Record<string, string> = {};
          (data.issues as { path: string[]; message: string }[]).forEach(issue => {
            errors[String(issue.path[0])] = issue.message;
          });
          setFieldErrors(errors);
        } else if (res.status === 429) {
          const retryAfter = Number(res.headers.get('Retry-After') ?? 0);
          setRateLimit(retryAfter <= 60 ? { kind: 'burst' } : { kind: 'daily', resetsIn: retryAfter });
        } else {
          setApiError(data.error ?? 'Something went wrong. Please try again.');
        }
        return;
      }
      setPlan(data.plan);
      setRemaining(data.remainingGenerationsToday ?? null);
      setSession(authSession);
    } catch {
      setApiError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (plan && session) return <PlanView plan={plan} remaining={remaining} session={session} onReset={handleReset} />;

  return (
    <div className="min-h-screen bg-white dark:bg-[#181510] transition-colors duration-300">
      <Nav />

      <div className="max-w-2xl mx-auto px-8 pb-24">

        {/* Header */}
        <div className="mb-12">
          <h1 className="font-display text-black dark:text-white text-[clamp(56px,10vw,88px)] leading-none uppercase tracking-tight mb-4">
            {isCalibration ? <>CALIBRATION<br /><span className="text-[#8d0b0b]">RUN.</span></> : <>LOG YOUR<br /><span className="text-[#8d0b0b]">RUN.</span></>}
          </h1>
          <p className="text-black/50 dark:text-white/50 text-sm font-medium tracking-wide text-pretty">
            {isCalibration
              ? 'Fill in what you actually ran. Your first training plan will be built from this data.'
              : "We'll build a fresh training plan around your latest effort."}
          </p>
        </div>

        {/* Calibration note */}
        {isCalibration && (
          <div className="mb-8 px-5 py-3 border border-[#8d0b0b]/30 bg-[#8d0b0b]/5 text-[#8d0b0b] text-sm tracking-wide">
            Distance is pre-filled from your prescription — adjust it if you ran more or less.
          </div>
        )}

        {/* Errors */}
        {apiError && (
          <div className="mb-8 px-5 py-3 border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-sm tracking-wide">
            {apiError}
          </div>
        )}
        {rateLimit?.kind === 'burst' && (
          <div className="mb-8 px-5 py-3 border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-sm tracking-wide">
            Too many requests — wait a moment and try again.
          </div>
        )}
        {rateLimit?.kind === 'daily' && (
          <div className="mb-8 px-5 py-3 border border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400 text-sm tracking-wide">
            <p className="font-bold mb-0.5 uppercase tracking-wider text-xs">Daily limit reached</p>
            <p>You&apos;ve used all 5 plan generations today. Resets at midnight UTC
              {rateLimit.resetsIn > 0 && ` (in ~${Math.ceil(rateLimit.resetsIn / 3600)}h)`}.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-10">

          {/* 01 — The run */}
          <SectionLabel number="01" title="The run" />

          <Field label="Date" error={fieldErrors.date}>
            <input type="date" required value={form.date}
              onChange={e => setField('date', e.target.value)}
              className={inputClass(fieldErrors.date)} />
          </Field>

          <div className="grid grid-cols-2 gap-8">
            <Field label="Distance" hint="miles" error={fieldErrors.distanceMiles}>
              <input type="number" step="0.01" min="0.01" placeholder="3.1" required
                value={form.distanceMiles} onChange={e => setField('distanceMiles', e.target.value)}
                className={inputClass(fieldErrors.distanceMiles)} />
            </Field>
            <Field label="Duration" hint="mm:ss" error={fieldErrors.durationMinutes}>
              <input type="text" placeholder="28:30" required
                value={form.durationMinutes} onChange={e => setField('durationMinutes', e.target.value)}
                className={inputClass(fieldErrors.durationMinutes)} />
            </Field>
          </div>

          {/* 02 — Performance */}
          <SectionLabel number="02" title="Performance" />

          <Field label="Avg pace" hint="mm:ss per mile" error={fieldErrors.averagePaceMinsPerMile}>
            <input type="text" placeholder="8:30"
              value={form.averagePaceMinsPerMile} onChange={e => setField('averagePaceMinsPerMile', e.target.value)}
              className={inputClass(fieldErrors.averagePaceMinsPerMile)} />
            {(() => {
              const parsed = parsePace(form.averagePaceMinsPerMile);
              if (!form.averagePaceMinsPerMile.trim() || parsed == null) return null;
              const m = Math.floor(parsed);
              const s = Math.round((parsed - m) * 60).toString().padStart(2, '0');
              return <p className="mt-1.5 text-xs text-[#8d0b0b] tracking-wide">= {m}:{s} min/mile</p>;
            })()}
          </Field>

          <div className="grid grid-cols-3 gap-6">
            <Field label="Avg HR" hint="Optional" error={fieldErrors.averageHeartRate}>
              <input type="number" min="1" placeholder="145"
                value={form.averageHeartRate} onChange={e => setField('averageHeartRate', e.target.value)}
                className={inputClass(fieldErrors.averageHeartRate)} />
            </Field>
            <Field label="Max HR" hint="Optional" error={fieldErrors.maxHeartRate}>
              <input type="number" min="1" placeholder="172"
                value={form.maxHeartRate} onChange={e => setField('maxHeartRate', e.target.value)}
                className={inputClass(fieldErrors.maxHeartRate)} />
            </Field>
            <Field label="Cadence" hint="Optional" error={fieldErrors.cadence}>
              <input type="number" min="1" placeholder="176"
                value={form.cadence} onChange={e => setField('cadence', e.target.value)}
                className={inputClass(fieldErrors.cadence)} />
            </Field>
          </div>

          {/* 03 — Notes */}
          <SectionLabel number="03" title="Notes" />

          <Field label="Energy level" hint="Optional">
            <div className="flex gap-3 pt-1">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setField('energyLevel', form.energyLevel === String(n) ? '' : String(n))}
                  className={`flex-1 py-2.5 text-sm font-bold border transition-colors ${
                    form.energyLevel === String(n)
                      ? 'border-[#8d0b0b] bg-[#8d0b0b]/10 text-[#8d0b0b]'
                      : 'border-black/10 dark:border-white/10 text-black/40 dark:text-white/40 hover:border-black/30 dark:hover:border-white/30'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="flex justify-between mt-1.5 text-[10px] text-black/25 dark:text-white/25">
              <span>exhausted</span><span>peak</span>
            </p>
          </Field>

          <Field label="How did it feel?" hint="Optional" error={fieldErrors.notes}>
            <textarea rows={3} placeholder="Legs felt heavy in the first mile, found my stride after…"
              value={form.notes} onChange={e => setField('notes', e.target.value)}
              className={`${inputClass(fieldErrors.notes)} resize-none`} />
          </Field>

          {/* Submit */}
          <div className="pt-4">
            <button type="submit" disabled={submitting || rateLimit?.kind === 'daily'}
              className="w-full bg-[#8d0b0b] hover:bg-[#6b0808] disabled:opacity-40 text-white font-display text-2xl tracking-widest uppercase py-5 transition-colors duration-200">
              {submitting ? 'GENERATING PLAN…' : 'LOG RUN'}
            </button>
            {submitting && (
              <p className="text-black/40 dark:text-white/35 text-xs tracking-[0.15em] text-center mt-4 uppercase">
                Building your training plan — this takes about 20 seconds
              </p>
            )}
            {!submitting && remaining !== null && (
              <p className="text-black/25 dark:text-white/20 text-xs tracking-[0.15em] text-center mt-4 uppercase">
                {remaining} plan generation{remaining !== 1 ? 's' : ''} remaining today
              </p>
            )}
          </div>

        </form>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LogPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <LogForm />
      </Suspense>
    </ProtectedRoute>
  );
}
