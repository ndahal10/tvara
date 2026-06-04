'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { UserProfileSchema } from '@/lib/schemas';
import ProtectedRoute from '@/components/ProtectedRoute';
import ThemeToggle from '@/components/ThemeToggle';

// ─── Field wrapper ────────────────────────────────────────────────────────────

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <label className="text-black/60 dark:text-white/70 text-xs font-semibold tracking-[0.18em] uppercase">
          {label}
        </label>
        {hint && (
          <span className="text-black/30 dark:text-white/30 text-xs tracking-wide">{hint}</span>
        )}
      </div>
      {children}
      {error && (
        <p className="mt-1.5 text-xs text-red-500 dark:text-red-400 tracking-wide">{error}</p>
      )}
    </div>
  );
}

const inputBase =
  'w-full bg-transparent border-b border-black/20 dark:border-white/20 focus:border-[#8d0b0b] dark:focus:border-[#8d0b0b] px-0 py-2.5 text-black dark:text-white text-sm outline-none transition-colors duration-200 placeholder-black/25 dark:placeholder-white/20';

const selectBase =
  'w-full bg-white dark:bg-[#181510] border-b border-black/20 dark:border-white/20 focus:border-[#8d0b0b] px-0 py-2.5 text-black dark:text-white text-sm outline-none transition-colors duration-200 appearance-none cursor-pointer';

function inputClass(error?: string) {
  return error ? `${inputBase} !border-b-red-400` : inputBase;
}

function selectClass(error?: string) {
  return error ? `${selectBase} !border-b-red-400` : selectBase;
}

// ─── Section label ────────────────────────────────────────────────────────────

function SectionLabel({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-4 py-2">
      <span className="text-[#8d0b0b] text-xs font-bold tracking-[0.3em]">{number}</span>
      <span className="flex-1 h-px bg-black/10 dark:bg-white/10" />
      <span className="text-black/40 dark:text-white/40 text-xs font-semibold tracking-[0.25em] uppercase">
        {title}
      </span>
    </div>
  );
}

// ─── Form ─────────────────────────────────────────────────────────────────────

interface FormFields {
  name: string;
  age: string;
  gender: string;
  heightFt: string;
  heightIn: string;
  weightLbs: string;
  fitnessLevel: string;
  weeklyMileageMiles: string;
  raceGoalDistance: string;
  injuryHistory: string;
  availabilityDays: string;
}

const EMPTY_FORM: FormFields = {
  name: '',
  age: '',
  gender: '',
  heightFt: '',
  heightIn: '0',
  weightLbs: '',
  fitnessLevel: '',
  weeklyMileageMiles: '',
  raceGoalDistance: 'none',
  injuryHistory: '',
  availabilityDays: '',
};

function OnboardingForm() {
  const { user } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState<FormFields>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function setField(field: keyof FormFields, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const heightFt = parseInt(form.heightFt, 10);
    const heightIn = parseInt(form.heightIn, 10);
    const heightInches = form.heightFt ? heightFt * 12 + (isNaN(heightIn) ? 0 : heightIn) : undefined;

    const payload = {
      name: form.name,
      age: parseInt(form.age, 10),
      gender: form.gender,
      heightInches,
      weightLbs: parseFloat(form.weightLbs),
      fitnessLevel: form.fitnessLevel,
      weeklyMileageMiles: parseFloat(form.weeklyMileageMiles),
      raceGoalDistance: form.raceGoalDistance || undefined,
      injuryHistory: form.injuryHistory || undefined,
      availabilityDays: parseInt(form.availabilityDays, 10),
    };

    const result = UserProfileSchema.safeParse(payload);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        errors[String(issue.path[0])] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: dbError } = await supabase.from('profiles').upsert({
        id: user!.id,
        name: result.data.name,
        age: result.data.age,
        gender: result.data.gender,
        height_inches: result.data.heightInches ?? null,
        weight_lbs: result.data.weightLbs,
        fitness_level: result.data.fitnessLevel,
        weekly_mileage_miles: result.data.weeklyMileageMiles,
        race_goal_distance: result.data.raceGoalDistance ?? null,
        injury_history: result.data.injuryHistory ?? null,
        availability_days: result.data.availabilityDays,
      });
      if (dbError) throw dbError;
      router.push('/calibration');
    } catch (err) {
      console.error('Profile save failed:', err);
      setError('Failed to save your profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#181510] transition-colors duration-300">

      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-6">
        <span className="text-black dark:text-white text-xl font-bold tracking-widest uppercase">
          Tvara
        </span>
        <ThemeToggle />
      </nav>

      <div className="max-w-2xl mx-auto px-8 pb-24">

        {/* Header */}
        <div className="mb-14">
          <h1 className="font-display text-black dark:text-white text-[clamp(56px,10vw,96px)] leading-none uppercase tracking-tight mb-4">
            BUILD YOUR<br />
            <span className="text-[#8d0b0b]">PLAN.</span>
          </h1>
          <p className="text-black/50 dark:text-white/50 text-sm font-medium tracking-wide max-w-sm text-pretty">
            We build your training around your body and your goals —&nbsp;not a generic template.
          </p>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mb-8 px-5 py-3 border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-sm tracking-wide">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-10">

          {/* ── 01 About you ─────────────────────────────────────────────── */}
          <SectionLabel number="01" title="About you" />

          <Field label="What do we call you?" error={fieldErrors.name}>
            <input
              type="text"
              placeholder="Your name"
              required
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              className={inputClass(fieldErrors.name)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-8">
            <Field label="Age" error={fieldErrors.age}>
              <input
                type="number"
                min="13"
                max="100"
                placeholder="28"
                required
                value={form.age}
                onChange={(e) => setField('age', e.target.value)}
                className={inputClass(fieldErrors.age)}
              />
            </Field>

            <Field label="Weight" hint="lbs" error={fieldErrors.weightLbs}>
              <input
                type="number"
                step="0.1"
                min="1"
                placeholder="155"
                required
                value={form.weightLbs}
                onChange={(e) => setField('weightLbs', e.target.value)}
                className={inputClass(fieldErrors.weightLbs)}
              />
            </Field>
          </div>

          <Field label="Height" hint="Optional" error={fieldErrors.heightFt || fieldErrors.heightInches}>
            <div className="grid grid-cols-2 gap-4">
              <div className="relative">
                <input
                  type="number"
                  min="3"
                  max="8"
                  placeholder="5"
                  value={form.heightFt}
                  onChange={(e) => setField('heightFt', e.target.value)}
                  className={inputClass(fieldErrors.heightFt)}
                />
                <span className="absolute right-0 bottom-2.5 text-black/30 dark:text-white/30 text-xs">ft</span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="11"
                  placeholder="10"
                  value={form.heightIn}
                  onChange={(e) => setField('heightIn', e.target.value)}
                  className={inputClass()}
                />
                <span className="absolute right-0 bottom-2.5 text-black/30 dark:text-white/30 text-xs">in</span>
              </div>
            </div>
          </Field>

          <Field label="Gender" error={fieldErrors.gender}>
            <select
              required
              value={form.gender}
              onChange={(e) => setField('gender', e.target.value)}
              className={selectClass(fieldErrors.gender)}
            >
              <option value="" className="bg-white dark:bg-[#181510]">Select…</option>
              <option value="male" className="bg-white dark:bg-[#181510]">Male</option>
              <option value="female" className="bg-white dark:bg-[#181510]">Female</option>
              <option value="non_binary" className="bg-white dark:bg-[#181510]">Non-binary</option>
              <option value="prefer_not_to_say" className="bg-white dark:bg-[#181510]">Prefer not to say</option>
            </select>
          </Field>

          {/* ── 02 Your running ──────────────────────────────────────────── */}
          <SectionLabel number="02" title="Your running" />

          <Field label="Where are you right now?" error={fieldErrors.fitnessLevel}>
            <select
              required
              value={form.fitnessLevel}
              onChange={(e) => setField('fitnessLevel', e.target.value)}
              className={selectClass(fieldErrors.fitnessLevel)}
            >
              <option value="" className="bg-white dark:bg-[#181510]">Select your level…</option>
              <option value="beginner" className="bg-white dark:bg-[#181510]">Beginner — new or returning after a break</option>
              <option value="intermediate" className="bg-white dark:bg-[#181510]">Intermediate — running consistently 6+ months</option>
              <option value="advanced" className="bg-white dark:bg-[#181510]">Advanced — regular racing, structured training</option>
              <option value="elite" className="bg-white dark:bg-[#181510]">Elite — competitive, high mileage</option>
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-8">
            <Field label="Weekly mileage" hint="Current avg." error={fieldErrors.weeklyMileageMiles}>
              <input
                type="number"
                step="0.5"
                min="0"
                max="150"
                placeholder="20"
                required
                value={form.weeklyMileageMiles}
                onChange={(e) => setField('weeklyMileageMiles', e.target.value)}
                className={inputClass(fieldErrors.weeklyMileageMiles)}
              />
            </Field>

            <Field label="Days available" hint="Per week" error={fieldErrors.availabilityDays}>
              <input
                type="number"
                min="1"
                max="7"
                placeholder="4"
                required
                value={form.availabilityDays}
                onChange={(e) => setField('availabilityDays', e.target.value)}
                className={inputClass(fieldErrors.availabilityDays)}
              />
            </Field>
          </div>

          {/* ── 03 Your goals ────────────────────────────────────────────── */}
          <SectionLabel number="03" title="Your goals" />

          <Field label="Race goal" hint="Optional" error={fieldErrors.raceGoalDistance}>
            <select
              value={form.raceGoalDistance}
              onChange={(e) => setField('raceGoalDistance', e.target.value)}
              className={selectClass(fieldErrors.raceGoalDistance)}
            >
              <option value="none" className="bg-white dark:bg-[#181510]">No specific race goal</option>
              <option value="5k" className="bg-white dark:bg-[#181510]">5K</option>
              <option value="10k" className="bg-white dark:bg-[#181510]">10K</option>
              <option value="half_marathon" className="bg-white dark:bg-[#181510]">Half marathon</option>
              <option value="marathon" className="bg-white dark:bg-[#181510]">Marathon</option>
              <option value="ultra" className="bg-white dark:bg-[#181510]">Ultra</option>
            </select>
          </Field>

          <Field label="Injury history" hint="Optional" error={fieldErrors.injuryHistory}>
            <textarea
              rows={3}
              placeholder="e.g. stress fracture in left tibia (2024), occasional IT band tightness"
              value={form.injuryHistory}
              onChange={(e) => setField('injuryHistory', e.target.value)}
              className={`${inputClass(fieldErrors.injuryHistory)} resize-none`}
            />
          </Field>

          {/* Submit */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#8d0b0b] hover:bg-[#6b0808] disabled:opacity-40 text-white font-display text-2xl tracking-widest uppercase py-5 transition-colors duration-200"
            >
              {submitting ? 'SAVING…' : "LET'S RUN"}
            </button>
            <p className="text-black/25 dark:text-white/20 text-xs tracking-[0.15em] text-center mt-4 uppercase">
              Your data is used only to personalise your training
            </p>
          </div>

        </form>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  return (
    <ProtectedRoute>
      <OnboardingForm />
    </ProtectedRoute>
  );
}
