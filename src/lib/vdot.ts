// Jack Daniels VDOT implementation
// Reference: Daniels' Running Formula (2014), based on Daniels & Gilbert (1979)
//
// VDOT is an effective VO₂max derived from race performance. It is used both
// to predict times at other distances and to compute precise training paces.
//
// Core equations:
//   vo2(v)        = -4.60 + 0.182258v + 0.000104v²   (VO₂ at velocity v m/min)
//   pctMax(t)     = 0.8 + 0.1894393·e^(-0.012778t)
//                       + 0.2989558·e^(-0.1932605t)   (fraction of VO₂max at race duration t min)
//   VDOT          = vo2(v) / pctMax(t)

function vo2AtVelocity(v: number): number {
  return -4.60 + 0.182258 * v + 0.000104 * v * v;
}

function percentVO2MaxAtTime(t: number): number {
  return (
    0.8 +
    0.1894393 * Math.exp(-0.012778 * t) +
    0.2989558 * Math.exp(-0.1932605 * t)
  );
}

// ─── Core calculations ────────────────────────────────────────────────────────

export function computeVDOT(distanceMiles: number, timeMinutes: number): number {
  const v = (distanceMiles * 1609.344) / timeMinutes;
  return vo2AtVelocity(v) / percentVO2MaxAtTime(timeMinutes);
}

// Binary search for race time — the equation is not analytically invertible.
// Monotonically decreasing VDOT as t increases, so binary search is exact.
export function predictRaceTime(vdot: number, distanceMiles: number): number {
  const distMeters = distanceMiles * 1609.344;
  let lo = 1, hi = 600; // 1 min to 10 hours

  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    const computed = vo2AtVelocity(distMeters / mid) / percentVO2MaxAtTime(mid);
    if (Math.abs(computed - vdot) < 0.001) return mid;
    if (computed > vdot) lo = mid; else hi = mid;
  }

  return (lo + hi) / 2;
}

// Velocity (m/min) that corresponds to a given % of VDOT
// Derived by solving the quadratic: 0.000104v² + 0.182258v + (−4.60 − target) = 0
function velocityAtVO2Pct(vdot: number, pct: number): number {
  const target = (vdot * pct) / 100;
  const a = 0.000104;
  const b = 0.182258;
  const c = -4.60 - target;
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
}

function paceAtVO2Pct(vdot: number, pct: number): number {
  return 1609.344 / velocityAtVO2Pct(vdot, pct); // min/mile
}

// ─── Formatting ───────────────────────────────────────────────────────────────

function fmtPace(minsPerMile: number): string {
  const m = Math.floor(minsPerMile);
  const s = Math.round((minsPerMile - m) * 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatRaceTime(totalMinutes: number): string {
  const totalSeconds = Math.round(totalMinutes * 60);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatPacePerMile(minsPerMile: number): string {
  return fmtPace(minsPerMile);
}

// ─── Training zones ───────────────────────────────────────────────────────────
//
// Zones follow Daniels' E / M / T / I / R designations.
// Each zone is a pace range in min/mile; "slow" is the recovery end (lower %VO₂max),
// "fast" is the harder end (higher %VO₂max).
//
// Zone     % VO₂max   Purpose
// Easy      59–74     Base aerobic volume, recovery
// Marathon  75–84     Race-day sustainable pace
// Threshold 83–88     Lactate threshold; comfortably hard
// Interval  95–100    VO₂max development; track repeats
// Repetition 105–120  Speed / economy; short fast repeats

export interface TrainingZones {
  easy:       { slow: string; fast: string };
  marathon:   { slow: string; fast: string };
  threshold:  { slow: string; fast: string };
  interval:   { slow: string; fast: string };
  repetition: { slow: string; fast: string };
}

export function computeTrainingZones(vdot: number): TrainingZones {
  return {
    easy:       { slow: fmtPace(paceAtVO2Pct(vdot, 59)),  fast: fmtPace(paceAtVO2Pct(vdot, 74))  },
    marathon:   { slow: fmtPace(paceAtVO2Pct(vdot, 75)),  fast: fmtPace(paceAtVO2Pct(vdot, 84))  },
    threshold:  { slow: fmtPace(paceAtVO2Pct(vdot, 83)),  fast: fmtPace(paceAtVO2Pct(vdot, 88))  },
    interval:   { slow: fmtPace(paceAtVO2Pct(vdot, 95)),  fast: fmtPace(paceAtVO2Pct(vdot, 100)) },
    repetition: { slow: fmtPace(paceAtVO2Pct(vdot, 105)), fast: fmtPace(paceAtVO2Pct(vdot, 120)) },
  };
}

// ─── Feeling adjustment ───────────────────────────────────────────────────────
//
// Shifts VDOT ±2–6% based on subjective readiness.
// Research shows race performance varies ~3–5% with fatigue state.

const FEELING_FACTOR: Record<number, number> = {
  1: 0.94, // very fatigued
  2: 0.97, // a bit tired
  3: 1.00, // normal
  4: 1.02, // good
  5: 1.04, // peak form
};

export function applyFeelingAdjustment(vdot: number, feelingLevel: number): number {
  return vdot * (FEELING_FACTOR[feelingLevel] ?? 1.0);
}

// ─── Best reference run ───────────────────────────────────────────────────────
//
// Finds the run that maximises computed VDOT. The formula inherently discounts
// short bursts via percentVO2MaxAtTime, so a sustained fast effort naturally
// wins over a brief sprint. Requires a pace-logged run of at least 1 mile.

export interface ReferenceRun {
  date: string;
  distanceMiles: number;
  paceMinPerMile: number;
  vdot: number;
}

export function findBestReferenceRun(
  logs: Array<{
    date: string;
    distanceMiles: number;
    durationMinutes: number;
    averagePaceMinsPerMile?: number;
  }>
): ReferenceRun | null {
  let best: ReferenceRun | null = null;

  for (const log of logs) {
    if (log.averagePaceMinsPerMile == null || log.distanceMiles < 1) continue;
    const vdot = computeVDOT(log.distanceMiles, log.durationMinutes);
    if (best === null || vdot > best.vdot) {
      best = {
        date: log.date,
        distanceMiles: log.distanceMiles,
        paceMinPerMile: log.averagePaceMinsPerMile,
        vdot,
      };
    }
  }

  return best;
}

// ─── Profile-based VDOT estimate ─────────────────────────────────────────────
//
// Used when no pace data exists. Rough empirical mapping from fitness level +
// weekly mileage. Confidence must be flagged as "low" when this path is taken.

export function estimateVDOTFromProfile(
  fitnessLevel: string,
  weeklyMileage: number
): number {
  if (fitnessLevel === "elite") return weeklyMileage >= 50 ? 62 : 56;
  if (fitnessLevel === "advanced") return weeklyMileage >= 50 ? 54 : weeklyMileage >= 35 ? 50 : 46;
  if (fitnessLevel === "intermediate") return weeklyMileage >= 35 ? 44 : weeklyMileage >= 20 ? 40 : 36;
  // beginner
  return weeklyMileage >= 10 ? 33 : 30;
}
