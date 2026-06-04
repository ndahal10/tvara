import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { adminClient } from "@/lib/supabase/admin";
import { PredictionRequestSchema, PredictionReasoningSchema } from "@/lib/schemas";
import { z } from "zod";

const PredictionOutputSchema = PredictionReasoningSchema.extend({
  reasoning: z.string().max(600).catch(({ input }) => String(input).slice(0, 600)),
});
import type { UserProfile, RunLog } from "@/lib/schemas";
import { buildPredictionReasoningPrompt } from "@/lib/prompts";
import {
  findBestReferenceRun,
  estimateVDOTFromProfile,
  applyFeelingAdjustment,
  predictRaceTime,
  computeTrainingZones,
  formatRaceTime,
  formatPacePerMile,
} from "@/lib/vdot";
import { withMetrics } from "@/lib/withMetrics";
import { sanitizeUserText } from "@/lib/sanitize";

const anthropic = new Anthropic();
const DAILY_PREDICTION_LIMIT = 3;

async function getVerifiedUserId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  try {
    const { data: { user }, error } = await adminClient.auth.getUser(token);
    if (error || !user) return null;
    return user.id;
  } catch {
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProfile(row: any): UserProfile {
  return {
    name: row.name,
    age: row.age,
    gender: row.gender,
    heightInches: row.height_inches ?? undefined,
    weightLbs: row.weight_lbs,
    fitnessLevel: row.fitness_level,
    weeklyMileageMiles: row.weekly_mileage_miles,
    raceGoalDistance: row.race_goal_distance ?? undefined,
    injuryHistory: row.injury_history ?? undefined,
    availabilityDays: row.availability_days,
    preferredRunTime: row.preferred_run_time ?? undefined,
    terrainPreference: row.terrain_preference ?? undefined,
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
    isCalibration: row.is_calibration ?? false,
    energyLevel: row.energy_level ?? undefined,
  };
}

async function checkDailyPredictionLimit(
  userId: string,
  today: string
): Promise<{ allowed: boolean; remaining: number }> {
  const { count, error } = await adminClient
    .from("race_predictions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", `${today}T00:00:00Z`)
    .lt("created_at", `${today}T24:00:00Z`);

  if (error) throw error;
  const current = count ?? 0;
  return {
    allowed: current < DAILY_PREDICTION_LIMIT,
    remaining: DAILY_PREDICTION_LIMIT - current,
  };
}

async function handler(req: NextRequest) {
  // ── Auth ─────────────────────────────────────────────────────────────────────
  const userId = await getVerifiedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Validate body ─────────────────────────────────────────────────────────────
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = PredictionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  const feelingLevel = parsed.data.feelingLevel;
  const feelingNote = parsed.data.feelingNote ? sanitizeUserText(parsed.data.feelingNote) : undefined;

  // ── Rate limit ────────────────────────────────────────────────────────────────
  const today = new Date().toISOString().slice(0, 10);
  const { allowed, remaining } = await checkDailyPredictionLimit(userId, today);
  if (!allowed) {
    const midnight = new Date(`${today}T24:00:00Z`);
    const secondsUntilReset = Math.ceil((midnight.getTime() - Date.now()) / 1000);
    return NextResponse.json(
      { error: `Daily prediction limit reached (${DAILY_PREDICTION_LIMIT}/day). Resets at midnight UTC.` },
      { status: 429, headers: { "Retry-After": String(secondsUntilReset) } }
    );
  }

  // ── Fetch profile + recent logs ───────────────────────────────────────────────
  const [profileRes, logsRes] = await Promise.all([
    adminClient.from("profiles").select("*").eq("id", userId).single(),
    adminClient
      .from("run_logs")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(30),
  ]);

  if (profileRes.error || !profileRes.data) {
    return NextResponse.json({ error: "Complete your profile first" }, { status: 422 });
  }

  const profile = mapProfile(profileRes.data);
  const recentLogs = (logsRes.data ?? []).map(mapRunLog);

  // ── Compute VDOT ──────────────────────────────────────────────────────────────
  const referenceRun = findBestReferenceRun(recentLogs);

  const baseVdot = referenceRun
    ? referenceRun.vdot
    : estimateVDOTFromProfile(profile.fitnessLevel, profile.weeklyMileageMiles);

  const adjustedVdot = applyFeelingAdjustment(baseVdot, feelingLevel);

  // ── Compute predictions and training zones ────────────────────────────────────
  const fiveKMinutes       = predictRaceTime(adjustedVdot, 3.10686);
  const tenKMinutes        = predictRaceTime(adjustedVdot, 6.21371);
  const halfMarathonMinutes = predictRaceTime(adjustedVdot, 13.1094);

  const fiveKPace       = fiveKMinutes / 3.10686;
  const tenKPace        = tenKMinutes / 6.21371;
  const halfPace        = halfMarathonMinutes / 13.1094;

  const predictions = {
    fiveK:        { time: formatRaceTime(fiveKMinutes),        pacePerMile: formatPacePerMile(fiveKPace) },
    tenK:         { time: formatRaceTime(tenKMinutes),         pacePerMile: formatPacePerMile(tenKPace)  },
    halfMarathon: { time: formatRaceTime(halfMarathonMinutes), pacePerMile: formatPacePerMile(halfPace)  },
  };

  const trainingZones = computeTrainingZones(adjustedVdot);

  // ── Call Claude for confidence + reasoning ────────────────────────────────────
  const { system, user } = buildPredictionReasoningPrompt(
    profile,
    recentLogs,
    { level: feelingLevel, note: feelingNote },
    referenceRun,
    adjustedVdot,
    {
      fiveK:        `${predictions.fiveK.time} (${predictions.fiveK.pacePerMile}/mi)`,
      tenK:         `${predictions.tenK.time} (${predictions.tenK.pacePerMile}/mi)`,
      halfMarathon: `${predictions.halfMarathon.time} (${predictions.halfMarathon.pacePerMile}/mi)`,
    }
  );

  let reasoning: { confidence: string; reasoning: string };

  try {
    const response = await anthropic.messages.parse({
      model: "claude-sonnet-4-6",
      max_tokens: 512,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: user }],
      output_config: { format: zodOutputFormat(PredictionOutputSchema) },
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return NextResponse.json({ error: "Prediction reasoning failed — please try again" }, { status: 502 });
    }

    reasoning = response.parsed_output;

    // Force low confidence when no pace data exists
    if (referenceRun === null) {
      reasoning = { ...reasoning, confidence: "low" };
    }
  } catch (err) {
    console.error("Claude predict call failed:", err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: "Prediction failed — please try again" }, { status: 502 });
  }

  // ── Persist prediction ────────────────────────────────────────────────────────
  const createdAt = new Date().toISOString();

  const { error: saveError } = await adminClient.from("race_predictions").insert({
    user_id: userId,
    feeling_level: feelingLevel,
    feeling_note: feelingNote ?? null,
    vdot: adjustedVdot,
    predictions,
    training_zones: trainingZones,
    confidence: reasoning.confidence,
    reasoning: reasoning.reasoning,
  });

  // Storage failure is non-fatal — return the prediction regardless
  if (saveError) {
    console.error("race_predictions insert failed:", saveError.message);
  }

  return NextResponse.json(
    {
      prediction: {
        vdot: adjustedVdot,
        predictions,
        trainingZones,
        confidence: reasoning.confidence,
        reasoning: reasoning.reasoning,
        feelingLevel,
        createdAt,
      },
      remainingToday: remaining - 1,
    },
    { status: 201 }
  );
}

export const POST = withMetrics("/api/predict", handler);
