import { NextRequest, NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin";
import { RunLogSchema, TrainingPlanSchema } from "@/lib/schemas";
import { withMetrics } from "@/lib/withMetrics";
import { sanitizeUserText } from "@/lib/sanitize";
import {
  checkDailyPlanLimit,
  generateAndSavePlan,
  DAILY_PLAN_LIMIT,
} from "@/lib/planGeneration";

// ─── Auth helper ──────────────────────────────────────────────────────────────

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

  // ── Step 3: Verify profile exists ────────────────────────────────────────────
  const { data: profileRow, error: profileError } = await adminClient
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .single();

  if (profileError || !profileRow) {
    return NextResponse.json(
      { error: "Complete your profile before generating a plan" },
      { status: 422 }
    );
  }

  // ── Step 4: Detect duplicate run log (same user + date + distance + duration) ─
  const { data: existingRunLog } = await adminClient
    .from("run_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("date", log.date)
    .eq("distance_miles", log.distanceMiles)
    .eq("duration_minutes", log.durationMinutes)
    .limit(1)
    .maybeSingle();

  const isNewLog = !existingRunLog;

  // ── Step 5: Daily plan limit check ──────────────────────────────────────────
  const today = new Date().toISOString().slice(0, 10);
  const { allowed, remaining } = await checkDailyPlanLimit(userId, today);

  if (!allowed) {
    // Recovery path: if the user hit the limit due to a network timeout on a previous
    // attempt, return the plan that was already generated rather than a 429.
    const { data: planRow } = await adminClient
      .from("training_plans")
      .select("weekly_plan, reasoning, generated_at, prompt_version")
      .eq("user_id", userId)
      .eq("is_active", true)
      .gte("created_at", `${today}T00:00:00Z`)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planRow) {
      const parsed = TrainingPlanSchema.safeParse({
        weeklyPlan: planRow.weekly_plan,
        reasoning: planRow.reasoning,
        generatedAt: planRow.generated_at,
        promptVersion: planRow.prompt_version,
      });
      if (parsed.success) {
        if (isNewLog) {
          await adminClient.from("run_logs").insert({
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
        }
        return NextResponse.json(
          { savedLog: log, plan: parsed.data, remainingGenerationsToday: 0 },
          { status: 201 }
        );
      }
    }

    const now = new Date();
    const midnight = new Date(`${today}T24:00:00Z`);
    const secondsUntilReset = Math.ceil((midnight.getTime() - now.getTime()) / 1000);

    return NextResponse.json(
      { error: `Daily plan limit reached (${DAILY_PLAN_LIMIT}/day). Resets at midnight UTC.` },
      { status: 429, headers: { "Retry-After": String(secondsUntilReset) } }
    );
  }

  // ── Step 6: Save run log (skip if duplicate from a previous attempt) ─────────
  if (isNewLog) {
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
  }

  // ── Step 7: Generate and save plan ──────────────────────────────────────────
  let plan;
  try {
    plan = await generateAndSavePlan(userId);
  } catch (err) {
    console.error("Plan generation failed:", err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { error: "Plan generation failed — please try again" },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { savedLog: log, plan, remainingGenerationsToday: remaining },
    { status: 201 }
  );
}

export const POST = withMetrics('/api/log', handler);
