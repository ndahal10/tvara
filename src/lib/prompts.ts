import type { UserProfile, RunLog, CalibrationPrescription } from "@/lib/schemas";
import { sanitizeUserText } from "@/lib/sanitize";

// ─── Versioning ───────────────────────────────────────────────────────────────

export const PROMPT_VERSION = "1.5.0";

export interface PromptPayload {
  system: string;
  user: string;
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function formatPace(minsPerMile: number): string {
  const m = Math.floor(minsPerMile);
  const s = Math.round((minsPerMile - m) * 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

// ─── Actual weekly mileage ────────────────────────────────────────────────────
//
// Computes average weekly mileage from log history. Returns null when there
// isn't enough data (fewer than 2 runs or less than a week of history) so the
// caller can fall back to the self-reported profile value.

function computeWeeklyMileage(logs: RunLog[]): number | null {
  if (logs.length < 2) return null;
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const daySpan =
    (new Date(sorted[sorted.length - 1].date).getTime() - new Date(sorted[0].date).getTime()) /
    (1000 * 60 * 60 * 24);
  if (daySpan < 6) return null;
  const totalMiles = sorted.reduce((sum, l) => sum + l.distanceMiles, 0);
  return Math.round((totalMiles / (daySpan / 7)) * 10) / 10;
}

// ─── Log summariser ───────────────────────────────────────────────────────────

function summariseLogs(logs: RunLog[]): string {
  if (logs.length === 0) return "No recent runs logged.";

  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));

  const totalMiles = sorted.reduce((sum, l) => sum + l.distanceMiles, 0);
  const avgMiles = totalMiles / sorted.length;
  const longestRun = Math.max(...sorted.map((l) => l.distanceMiles));

  const paceEntries = sorted.filter((l) => l.averagePaceMinsPerMile != null);
  const avgPace =
    paceEntries.length > 0
      ? paceEntries.reduce((sum, l) => sum + l.averagePaceMinsPerMile!, 0) / paceEntries.length
      : null;

  const hrEntries = sorted.filter((l) => l.averageHeartRate != null);
  const avgHR =
    hrEntries.length > 0
      ? Math.round(hrEntries.reduce((sum, l) => sum + l.averageHeartRate!, 0) / hrEntries.length)
      : null;
  const maxHR =
    sorted.some((l) => l.maxHeartRate != null)
      ? Math.max(...sorted.filter((l) => l.maxHeartRate != null).map((l) => l.maxHeartRate!))
      : null;

  const cadenceEntries = sorted.filter((l) => l.cadence != null);
  const avgCadence =
    cadenceEntries.length > 0
      ? Math.round(cadenceEntries.reduce((sum, l) => sum + l.cadence!, 0) / cadenceEntries.length)
      : null;

  const energyEntries = sorted.filter((l) => l.energyLevel != null);
  const avgEnergy =
    energyEntries.length > 0
      ? (energyEntries.reduce((sum, l) => sum + l.energyLevel!, 0) / energyEntries.length).toFixed(1)
      : null;

  const dates = sorted.map((l) => l.date);
  const daySpan =
    (new Date(dates[dates.length - 1]).getTime() - new Date(dates[0]).getTime()) /
    (1000 * 60 * 60 * 24);
  const weeksSpan = Math.max(daySpan / 7, 1);
  const runsPerWeek = (sorted.length / weeksSpan).toFixed(1);

  const lines = [
    `Runs logged: ${sorted.length} over the past ~${Math.round(weeksSpan)} week(s)`,
    `Average runs per week: ${runsPerWeek}`,
    `Total distance: ${totalMiles.toFixed(1)} miles`,
    `Average distance per run: ${avgMiles.toFixed(1)} miles`,
    `Longest run: ${longestRun.toFixed(1)} miles`,
  ];

  if (avgPace !== null) {
    lines.push(`Average pace: ${formatPace(avgPace)} min/mile`);
    if (paceEntries.length >= 4) {
      const mid = Math.floor(paceEntries.length / 2);
      const olderAvg = paceEntries.slice(0, mid).reduce((s, l) => s + l.averagePaceMinsPerMile!, 0) / mid;
      const newerAvg = paceEntries.slice(mid).reduce((s, l) => s + l.averagePaceMinsPerMile!, 0) / (paceEntries.length - mid);
      const diff = olderAvg - newerAvg;
      if (Math.abs(diff) > 0.1) {
        lines.push(`Pace trend: ${diff > 0 ? "improving" : "slowing"} (~${Math.abs(diff).toFixed(1)} min/mile over the window)`);
      }
    }
  }

  if (avgHR !== null) lines.push(`Average heart rate: ${avgHR} bpm`);
  if (maxHR !== null) lines.push(`Peak heart rate recorded: ${maxHR} bpm`);
  if (avgCadence !== null) lines.push(`Average cadence: ${avgCadence} spm`);
  if (avgEnergy !== null) lines.push(`Average energy level reported: ${avgEnergy}/5`);

  const recentNotes = sorted
    .filter((l) => l.notes?.trim())
    .slice(-3)
    .map((l) => `  ${l.date}: "${l.notes}"`);
  if (recentNotes.length > 0) {
    lines.push(`Recent run notes:\n${recentNotes.join("\n")}`);
  }

  return lines.join("\n");
}

// ─── Individual log formatter ─────────────────────────────────────────────────

function formatLog(log: RunLog): string {
  const parts = [
    `${log.date}:`,
    `${log.distanceMiles.toFixed(1)} mi`,
    `${log.durationMinutes} min`,
  ];

  if (log.averagePaceMinsPerMile != null) {
    const mins = Math.floor(log.averagePaceMinsPerMile);
    const secs = Math.round((log.averagePaceMinsPerMile - mins) * 60).toString().padStart(2, "0");
    parts.push(`${mins}:${secs}/mi`);
  }

  if (log.averageHeartRate != null) parts.push(`${log.averageHeartRate} bpm avg`);
  if (log.maxHeartRate != null) parts.push(`${log.maxHeartRate} bpm max`);
  if (log.cadence != null) parts.push(`${log.cadence} spm`);
  if (log.energyLevel != null) parts.push(`energy ${log.energyLevel}/5`);
  if (log.notes) parts.push(`(${sanitizeUserText(log.notes)})`);

  return parts.join(" | ");
}

// ─── buildCalibrationPrompt ───────────────────────────────────────────────────

export function buildCalibrationPrompt(profile: UserProfile): PromptPayload {
  const system = `You are an expert running coach designing a calibration run for a \
new user. Your goal is to prescribe a single, easy-effort run that establishes a \
reliable performance baseline — not to challenge or fatigue the runner.

Respond with a single valid JSON object — no markdown fences, no prose outside the JSON:

{
  "distanceMiles": <number — see distance guidance below>,
  "description": <string, max 600 chars — what to do, how to pace it, what easy effort feels like for them>,
  "whatToTrack": <string, max 300 chars — what data to pay attention to: pace, breathing, HR, how legs felt>
}

Distance guidance (adapt based on BOTH fitness level and current weekly mileage):
- True beginner or ≤ 3 miles/week: 0.5 miles
- Beginner with some base (3–8 miles/week): 0.75 miles
- Low-intermediate (8–15 miles/week): 1.0–1.5 miles
- Intermediate (15–25 miles/week): 2.0 miles
- Advanced (25–40 miles/week): 3.0 miles
- Elite (40+ miles/week): 4.0–5.0 miles

The run must always be at an easy, conversational pace. Never prescribe intervals, \
tempo effort, or race pace for a calibration run.`;

  const goal =
    profile.raceGoalDistance && profile.raceGoalDistance !== "none"
      ? profile.raceGoalDistance.replace("_", " ")
      : "general fitness";

  const injuryNote = profile.injuryHistory?.trim()
    ? `Injury history: ${sanitizeUserText(profile.injuryHistory)}`
    : "No reported injuries.";

  const bmiCalib = profile.heightInches
    ? (profile.weightLbs / (profile.heightInches ** 2) * 703).toFixed(1)
    : null;

  const user = `Prescribe a calibration run for this new runner.

## Athlete Profile
- Age: ${profile.age}
- Gender: ${profile.gender === "prefer_not_to_say" ? "not specified" : profile.gender.replace("_", " ")}
- Height: ${profile.heightInches ? `${Math.floor(profile.heightInches / 12)}'${profile.heightInches % 12}"` : "not specified"}
- Weight: ${profile.weightLbs} lbs${bmiCalib ? ` (BMI ${bmiCalib})` : ""}
- Fitness level: ${profile.fitnessLevel}
- Current weekly mileage: ${profile.weeklyMileageMiles} miles/week
- Race goal: ${goal}
- Preferred run time: ${profile.preferredRunTime ?? "no preference"}
- Terrain preference: ${profile.terrainPreference ?? "no preference"}
- ${injuryNote}

Respond with the JSON calibration prescription only.`;

  return { system, user };
}

// ─── buildPredictionReasoningPrompt ──────────────────────────────────────────

export function buildPredictionReasoningPrompt(
  profile: UserProfile,
  recentLogs: RunLog[],
  feeling: { level: number; note?: string },
  referenceRun: { distanceMiles: number; paceMinPerMile: number; vdot: number; date: string } | null,
  adjustedVdot: number,
  predictions: { fiveK: string; tenK: string; halfMarathon: string }
): PromptPayload {
  const FEELING_LABELS: Record<number, string> = {
    1: "very fatigued / heavy legs",
    2: "a bit tired",
    3: "normal / average",
    4: "fresh and strong",
    5: "peak form / race-ready",
  };
  const feelingLabel = FEELING_LABELS[feeling.level] ?? "normal";
  const feelingContext = feeling.note?.trim()
    ? `${feelingLabel} — "${feeling.note}"`
    : feelingLabel;

  const paceRunCount = recentLogs.filter(l => l.averagePaceMinsPerMile != null).length;

  const system = `You are an expert running coach reviewing race time predictions computed \
via the Jack Daniels VDOT formula.

Your only job: assess prediction confidence and explain the results to the athlete in clear, \
actionable bullet points. Do NOT change or question the predicted times — they are \
mathematically derived.

Confidence rules:
- high: reference run ≥ 3 miles, 5+ runs with pace data
- moderate: reference run 1–3 miles, OR 3–4 runs with pace data
- low: fewer than 3 pace-logged runs, reference run < 1 mile, or VDOT estimated from profile only

These predictions are based on training runs, not races. Race-day performance is typically \
3–7% better due to adrenaline, taper, and competition — mention this once if confidence \
is moderate or high.

Respond with a single valid JSON object — no markdown fences, no prose outside the JSON:
{
  "confidence": <"low" | "moderate" | "high">,
  "reasoning": <string — exactly 3 to 5 bullet points, each on its own line starting with \
"• ". Max 120 chars each. Cover: data source used, key insight about training, \
feeling adjustment effect, how to improve accuracy next time. No intro or closing sentence.>
}`;

  const refRunText = referenceRun
    ? `${referenceRun.distanceMiles.toFixed(1)} mi at ${formatPace(referenceRun.paceMinPerMile)} /mi (${referenceRun.date})`
    : "none — VDOT estimated from fitness profile";

  const user = `Review these predictions for ${sanitizeUserText(profile.name)}.

## Data
- Reference run: ${refRunText}
- Adjusted VDOT: ${adjustedVdot.toFixed(1)}
- Pace-logged runs: ${paceRunCount} of ${recentLogs.length} total
- Feeling today: ${feelingContext} (${feeling.level}/5)
- Fitness level: ${profile.fitnessLevel}
- Weekly mileage: ${profile.weeklyMileageMiles} miles/week

## Computed Predictions
- 5K:            ${predictions.fiveK}
- 10K:           ${predictions.tenK}
- Half marathon: ${predictions.halfMarathon}

Respond with the JSON confidence assessment only.`;

  return { system, user };
}

// ─── buildPrompt ──────────────────────────────────────────────────────────────

export function buildPrompt(
  profile: UserProfile,
  recentLogs: RunLog[],
  calibration?: { prescription: CalibrationPrescription; runDate: string },
  feedback?: { rating: number; notes?: string }
): PromptPayload {
  const system = `You are an expert running coach with deep knowledge of periodisation, \
injury prevention, and training load management. You generate personalised weekly \
training plans based on a runner's profile and recent training history.

You always respond with a single valid JSON object — no markdown fences, no prose \
outside the JSON. The object must match this exact shape:

{
  "weeklyPlan": [
    {
      "dayOfWeek": <number 1–7, where 1 = Monday>,
      "type": <"easy" | "tempo" | "long" | "interval" | "rest" | "cross-train">,
      "distanceMiles": <positive number, omit for rest/cross-train days>,
      "description": <string, max 300 chars — specific instruction for this session>
    }
  ],
  "reasoning": <string — exactly 3 to 5 bullet points, each on its own line, starting \
with "• ". Each bullet is one concise insight (max 120 chars) explaining a specific \
decision: mileage target, workout type choice, injury consideration, or goal alignment. \
No intro sentence, no closing sentence — bullets only.>
}

Constraints:
- The athlete profile specifies how many days per week are available — use exactly that many run/activity days and fill the rest as rest days.
- Do not exceed a 10% increase over the athlete's current weekly mileage.
- If injury history is present, avoid workouts that stress the affected area.
- The plan covers one week (7 days total, dayOfWeek 1 through 7).`;

  const goal =
    profile.raceGoalDistance && profile.raceGoalDistance !== "none"
      ? profile.raceGoalDistance.replace("_", " ")
      : "general fitness";

  const injuryNote =
    profile.injuryHistory?.trim()
      ? `Injury history: ${sanitizeUserText(profile.injuryHistory)}`
      : "No reported injuries.";

  const calibrationBlock = calibration
    ? `\n## Calibration Run Context\nOn ${calibration.runDate}, this athlete completed a prescribed calibration run (${calibration.prescription.distanceMiles} mi easy). ` +
      `The prescription was: "${calibration.prescription.description}". ` +
      `Treat the actual performance data from that run as their true baseline — it is more reliable than self-reported fitness level.\n`
    : "";

  const feedbackBlock = feedback
    ? `\n## Previous Plan Feedback\nRating: ${feedback.rating}/5${feedback.notes ? ` — "${feedback.notes}"` : ""}.\nAdjust volume, intensity, and session types accordingly.\n`
    : "";

  const bmi = profile.heightInches
    ? (profile.weightLbs / (profile.heightInches ** 2) * 703).toFixed(1)
    : null;

  const actualMileage = computeWeeklyMileage(recentLogs);
  const mileageLine = actualMileage !== null
    ? `${actualMileage} miles/week (computed from recent logs — use this for the 10% rule; self-reported at signup: ${profile.weeklyMileageMiles} miles/week)`
    : `${profile.weeklyMileageMiles} miles/week (self-reported; not enough log history to compute actual)`;

  const user = `Generate a one-week training plan for the following athlete.

## Athlete Profile
- Name: ${sanitizeUserText(profile.name)}
- Age: ${profile.age}
- Gender: ${profile.gender === "prefer_not_to_say" ? "not specified" : profile.gender.replace("_", " ")}
- Height: ${profile.heightInches ? `${Math.floor(profile.heightInches / 12)}'${profile.heightInches % 12}"` : "not specified"}
- Weight: ${profile.weightLbs} lbs${bmi ? ` (BMI ${bmi})` : ""}
- Fitness level: ${profile.fitnessLevel}
- Current weekly mileage: ${mileageLine}
- Available training days per week: ${profile.availabilityDays}
- Preferred run time: ${profile.preferredRunTime ?? "no preference"}
- Terrain preference: ${profile.terrainPreference ?? "no preference"}
- Race goal: ${goal}
- ${injuryNote}
${calibrationBlock}${feedbackBlock}
## Recent Training Summary (last ${recentLogs.length} run${recentLogs.length !== 1 ? "s" : ""})
${summariseLogs(recentLogs)}

## Individual Sessions
${recentLogs.length > 0 ? recentLogs.map(formatLog).join("\n") : "None"}

Respond with the JSON training plan only.`;

  return { system, user };
}
