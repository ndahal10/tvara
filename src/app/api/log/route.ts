import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { RunLogSchema, PlannedRunSchema, TrainingPlanSchema } from "@/lib/schemas";
import type { UserProfile, RunLog } from "@/lib/schemas";
import { buildPrompt, PROMPT_VERSION } from "@/lib/prompts";
import type { CalibrationPrescription } from "@/lib/schemas";
import { withMetrics } from "@/lib/withMetrics";
import { sanitizeUserText } from "@/lib/sanitize";

// ─── Anthropic client ─────────────────────────────────────────────────────────

const anthropic = new Anthropic();

// ─── Claude output schema ─────────────────────────────────────────────────────

const ClaudeOutputSchema = z.object({
  weeklyPlan: z.array(PlannedRunSchema.extend({
    description: z.string().max(300).catch(({ input }) => String(input).slice(0, 300)),
  })),
  reasoning: z.string().max(2000).catch(({ input }) => String(input).slice(0, 2000)),
});

// ─── Rate limiter ─────────────────────────────────────────────────────────────
//
// Daily limit is derived by counting training_plans rows created today for the
// user — no separate counter table needed.

const DAILY_PLAN_LIMIT = 5;

async function checkDailyPlanLimit(
  userId: string,
  today: string
): Promise<{ allowed: boolean; remaining: number }> {
  const { count, error } = await adminClient
    .from("training_plans")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", `${today}T00:00:00Z`)
    .lt("created_at", `${today}T24:00:00Z`);

  if (error) throw error;

  const current = count ?? 0;
  if (current >= DAILY_PLAN_LIMIT) {
    return { allowed: false, remaining: 0 };
  }
  return { allowed: true, remaining: DAILY_PLAN_LIMIT - current };
}

// ─── Auth helper ──────────────────────────────────────────────────────────────
//
// Verifies the Supabase JWT from the Authorization header.
// Uses the admin client so no cookies are required in API routes.

async function getVerifiedUserId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7);
  try {
    const { data: { user }, error } = await adminClient.auth.getUser(token);
    if (error || !user) return null;
    return user.id;
  } catch (err) {
    console.error("getUser failed:", err instanceof Error ? err.message : String(err));
    return null;
  }
}

// ─── Row → domain type mappers ────────────────────────────────────────────────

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

// ─── POST /api/log ────────────────────────────────────────────────────────────

async function handler(req: NextRequest) {
  // ── Step 1: Verify Supabase JWT ──────────────────────────────────────────────
  const userId = await getVerifiedUserId(req);
  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized — valid session token required" },
      { status: 401 }
    );
  }

  // ── Step 2: Validate request body ───────────────────────────────────────────
  const contentLength = req.headers.get("content-length");
  if (contentLength && parseInt(contentLength, 10) > 10_000) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = RunLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid run log", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  const log = parsed.data;
  const isCalibration = log.isCalibration === true;

  // ── Step 3: Fetch profile ────────────────────────────────────────────────────
  const { data: profileRow, error: profileError } = await adminClient
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (profileError || !profileRow) {
    return NextResponse.json(
      { error: "Complete your profile before generating a plan" },
      { status: 422 }
    );
  }

  const profile = mapProfile(profileRow);

  // ── Step 4: Daily plan limit check ──────────────────────────────────────────
  const today = new Date().toISOString().slice(0, 10);
  const { allowed, remaining } = await checkDailyPlanLimit(userId, today);

  if (!allowed) {
    const now = new Date();
    const midnight = new Date(`${today}T24:00:00Z`);
    const secondsUntilReset = Math.ceil((midnight.getTime() - now.getTime()) / 1000);

    return NextResponse.json(
      { error: `Daily plan limit reached (${DAILY_PLAN_LIMIT}/day). Resets at midnight UTC.` },
      { status: 429, headers: { "Retry-After": String(secondsUntilReset) } }
    );
  }

  // ── Step 5: Save run log ─────────────────────────────────────────────────────
  const { error: logError } = await adminClient.from("run_logs").insert({
    user_id: userId,
    date: log.date,
    distance_miles: log.distanceMiles,
    duration_minutes: log.durationMinutes,
    average_pace_mins_per_mile: log.averagePaceMinsPerMile ?? null,
    average_heart_rate: log.averageHeartRate ?? null,
    max_heart_rate: log.maxHeartRate ?? null,
    cadence: log.cadence ?? null,
    notes: log.notes ? sanitizeUserText(log.notes) : null,
    is_calibration: isCalibration,
    energy_level: log.energyLevel ?? null,
  });

  if (logError) {
    console.error("run_logs insert failed:", logError.message);
    return NextResponse.json({ error: "Failed to save run log" }, { status: 500 });
  }

  // ── Step 6: Fetch last 14 logs for the prompt ────────────────────────────────
  const { data: logRows } = await adminClient
    .from("run_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .limit(14);

  const recentLogs = (logRows ?? []).map(mapRunLog);
  const logsForPrompt = recentLogs.length > 0 ? recentLogs : [log];

  const calibrationLog = recentLogs.find((l) => l.isCalibration);
  const calibrationContext =
    calibrationLog && profileRow.calibration_prescription
      ? {
          prescription: profileRow.calibration_prescription as CalibrationPrescription,
          runDate: calibrationLog.date,
        }
      : undefined;

  const { system, user } = buildPrompt(profile, logsForPrompt, calibrationContext);

  // ── Step 7: Call Claude ──────────────────────────────────────────────────────
  let claudeOutput: z.infer<typeof ClaudeOutputSchema>;

  try {
    const response = await anthropic.messages.parse({
      model: "claude-opus-4-6",
      max_tokens: 4096,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: user }],
      output_config: {
        format: zodOutputFormat(ClaudeOutputSchema),
      },
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "Plan generation was refused" }, { status: 422 });
    }

    if (!response.parsed_output) {
      return NextResponse.json(
        { error: "Claude returned an empty response — please try again" },
        { status: 502 }
      );
    }

    claudeOutput = response.parsed_output;
  } catch (err) {
    console.error("Claude call failed:", err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { error: "Plan generation failed — please try again" },
      { status: 502 }
    );
  }

  // ── Step 8: Validate the full plan ──────────────────────────────────────────
  const planResult = TrainingPlanSchema.safeParse({
    ...claudeOutput,
    generatedAt: new Date().toISOString(),
    promptVersion: PROMPT_VERSION,
  });

  if (!planResult.success) {
    console.error("Plan failed validation:", planResult.error.issues);
    return NextResponse.json(
      { error: "Generated plan failed validation — please try again" },
      { status: 502 }
    );
  }

  const plan = planResult.data;

  // ── Step 9: Deactivate old plans and save new one ───────────────────────────
  await adminClient
    .from("training_plans")
    .update({ is_active: false })
    .eq("user_id", userId);

  const { error: planError } = await adminClient.from("training_plans").insert({
    user_id: userId,
    generated_at: plan.generatedAt,
    prompt_version: plan.promptVersion,
    weekly_plan: plan.weeklyPlan,
    reasoning: plan.reasoning,
    is_active: true,
  });

  if (planError) {
    console.error("training_plans insert failed:", planError.message);
    return NextResponse.json({ error: "Failed to save training plan" }, { status: 500 });
  }

  return NextResponse.json(
    { savedLog: log, plan, remainingGenerationsToday: remaining },
    { status: 201 }
  );
}

export const POST = withMetrics('/api/log', handler);
