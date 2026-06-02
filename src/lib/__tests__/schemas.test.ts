import { describe, it, expect } from 'vitest';
import {
  RunLogSchema,
  UserProfileSchema,
  PlannedRunSchema,
  TrainingPlanSchema,
  PredictionRequestSchema,
  CalibrationPrescriptionSchema,
} from '../schemas';

// ─── RunLogSchema ─────────────────────────────────────────────────────────────

describe('RunLogSchema', () => {
  const valid = {
    date: '2026-06-01',
    distanceMiles: 5,
    durationMinutes: 45,
  };

  it('accepts a minimal valid log', () => {
    expect(RunLogSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts all optional fields', () => {
    const full = {
      ...valid,
      averagePaceMinsPerMile: 9,
      averageHeartRate: 145,
      maxHeartRate: 165,
      cadence: 170,
      notes: 'Felt strong',
      isCalibration: false,
    };
    expect(RunLogSchema.safeParse(full).success).toBe(true);
  });

  it('rejects negative distance', () => {
    expect(RunLogSchema.safeParse({ ...valid, distanceMiles: -1 }).success).toBe(false);
  });

  it('rejects zero duration', () => {
    expect(RunLogSchema.safeParse({ ...valid, durationMinutes: 0 }).success).toBe(false);
  });

  it('rejects invalid date format', () => {
    expect(RunLogSchema.safeParse({ ...valid, date: '01-06-2026' }).success).toBe(false);
    expect(RunLogSchema.safeParse({ ...valid, date: '2026/06/01' }).success).toBe(false);
  });

  it('rejects notes over 500 chars', () => {
    expect(RunLogSchema.safeParse({ ...valid, notes: 'x'.repeat(501) }).success).toBe(false);
  });
});

// ─── UserProfileSchema ────────────────────────────────────────────────────────

describe('UserProfileSchema', () => {
  const valid = {
    name: 'Neel',
    age: 25,
    gender: 'male',
    weightLbs: 160,
    fitnessLevel: 'intermediate',
    weeklyMileageMiles: 25,
    availabilityDays: 5,
  };

  it('accepts a valid profile', () => {
    expect(UserProfileSchema.safeParse(valid).success).toBe(true);
  });

  it('accepts all optional fields', () => {
    const full = {
      ...valid,
      raceGoalDistance: 'half_marathon',
      injuryHistory: 'Minor knee issue in 2024',
    };
    expect(UserProfileSchema.safeParse(full).success).toBe(true);
  });

  it('rejects age below 13', () => {
    expect(UserProfileSchema.safeParse({ ...valid, age: 12 }).success).toBe(false);
  });

  it('rejects age above 100', () => {
    expect(UserProfileSchema.safeParse({ ...valid, age: 101 }).success).toBe(false);
  });

  it('rejects invalid gender', () => {
    expect(UserProfileSchema.safeParse({ ...valid, gender: 'other' }).success).toBe(false);
  });

  it('rejects invalid fitness level', () => {
    expect(UserProfileSchema.safeParse({ ...valid, fitnessLevel: 'pro' }).success).toBe(false);
  });

  it('rejects weekly mileage over 150', () => {
    expect(UserProfileSchema.safeParse({ ...valid, weeklyMileageMiles: 151 }).success).toBe(false);
  });

  it('rejects availability days outside 1–7', () => {
    expect(UserProfileSchema.safeParse({ ...valid, availabilityDays: 0 }).success).toBe(false);
    expect(UserProfileSchema.safeParse({ ...valid, availabilityDays: 8 }).success).toBe(false);
  });

  it('rejects injury history over 1000 chars', () => {
    expect(UserProfileSchema.safeParse({ ...valid, injuryHistory: 'x'.repeat(1001) }).success).toBe(false);
  });
});

// ─── PlannedRunSchema ─────────────────────────────────────────────────────────

describe('PlannedRunSchema', () => {
  it('accepts a rest day without distance', () => {
    const restDay = { dayOfWeek: 1, type: 'rest', description: 'Rest day' };
    expect(PlannedRunSchema.safeParse(restDay).success).toBe(true);
  });

  it('accepts a run with distance', () => {
    const run = { dayOfWeek: 3, type: 'easy', distanceMiles: 5, description: 'Easy run' };
    expect(PlannedRunSchema.safeParse(run).success).toBe(true);
  });

  it('rejects invalid day of week', () => {
    expect(PlannedRunSchema.safeParse({ dayOfWeek: 0, type: 'easy', description: 'x' }).success).toBe(false);
    expect(PlannedRunSchema.safeParse({ dayOfWeek: 8, type: 'easy', description: 'x' }).success).toBe(false);
  });

  it('rejects invalid run type', () => {
    expect(PlannedRunSchema.safeParse({ dayOfWeek: 1, type: 'sprint', description: 'x' }).success).toBe(false);
  });

  it('rejects description over 300 chars', () => {
    expect(PlannedRunSchema.safeParse({ dayOfWeek: 1, type: 'easy', description: 'x'.repeat(301) }).success).toBe(false);
  });
});

// ─── PredictionRequestSchema ──────────────────────────────────────────────────

describe('PredictionRequestSchema', () => {
  it('accepts feeling level 1–5', () => {
    for (let i = 1; i <= 5; i++) {
      expect(PredictionRequestSchema.safeParse({ feelingLevel: i }).success).toBe(true);
    }
  });

  it('rejects feeling level outside 1–5', () => {
    expect(PredictionRequestSchema.safeParse({ feelingLevel: 0 }).success).toBe(false);
    expect(PredictionRequestSchema.safeParse({ feelingLevel: 6 }).success).toBe(false);
  });
});

// ─── CalibrationPrescriptionSchema ───────────────────────────────────────────

describe('CalibrationPrescriptionSchema', () => {
  const valid = {
    distanceMiles: 2,
    description: 'Easy effort run to establish baseline fitness.',
    whatToTrack: 'Note your average heart rate and pace.',
  };

  it('accepts valid prescription', () => {
    expect(CalibrationPrescriptionSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects distance over 10 miles', () => {
    expect(CalibrationPrescriptionSchema.safeParse({ ...valid, distanceMiles: 11 }).success).toBe(false);
  });
});

// ─── TrainingPlanSchema ───────────────────────────────────────────────────────

describe('TrainingPlanSchema', () => {
  const valid = {
    generatedAt: new Date().toISOString(),
    promptVersion: '1.0.0',
    weeklyPlan: [
      { dayOfWeek: 1, type: 'easy', distanceMiles: 4, description: 'Easy run' },
      { dayOfWeek: 7, type: 'rest', description: 'Rest day' },
    ],
    reasoning: 'Building base fitness.',
  };

  it('accepts a valid plan', () => {
    expect(TrainingPlanSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects invalid semver promptVersion', () => {
    expect(TrainingPlanSchema.safeParse({ ...valid, promptVersion: '1.0' }).success).toBe(false);
    expect(TrainingPlanSchema.safeParse({ ...valid, promptVersion: 'v1.0.0' }).success).toBe(false);
  });

  it('rejects non-datetime generatedAt', () => {
    expect(TrainingPlanSchema.safeParse({ ...valid, generatedAt: '2026-06-01' }).success).toBe(false);
  });

  it('rejects reasoning over 2000 chars', () => {
    expect(TrainingPlanSchema.safeParse({ ...valid, reasoning: 'x'.repeat(2001) }).success).toBe(false);
  });
});
