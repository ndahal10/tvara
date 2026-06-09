import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { adminClient } from "./supabase/admin";
import { PlannedRunSchema, TrainingPlanSchema } from "./schemas";
import type { UserProfile, RunLog, CalibrationPrescription } from "./schemas";
import { buildPrompt, PROMPT_VERSION } from "./prompts";

const anthropic = new Anthropic();

// No .max() here — same pattern as calibration-run: let Zod parse succeed,
// then truncate to the strict TrainingPlanSchema limits before saving.
const PLAN_DESCRIPTION_MAX = 300;
const PLAN_REASONING_MAX   = 2000;

export const ClaudeOutputSchema = z.object({
  weeklyPlan: z.array(PlannedRunSchema.extend({ description: z.string() })),
  reasoning: z.string(),
});

export const DAILY_PLAN_LIMIT = 2;

// ─── Mappers ──────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProfile(row: any): UserProfile {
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
export function mapRunLog(row: any): RunLog {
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

// ─── Rate limit ───────────────────────────────────────────────────────────────

export async function checkDailyPlanLimit(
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
  if (current >= DAILY_PLAN_LIMIT) return { allowed: false, remaining: 0 };
  return { allowed: true, remaining: DAILY_PLAN_LIMIT - current };
}

// ─── Core generation ──────────────────────────────────────────────────────────
//
// Fetches the user's profile and last 14 runs, calls Claude, validates the
// output, deactivates the previous plan, and saves the new one.
// Throws on any failure — callers decide how to surface errors.

export async function generateAndSavePlan(
  userId: string
): Promise<z.infer<typeof TrainingPlanSchema>> {
  const { data: profileRow, error: profileError } = await adminClient
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (profileError || !profileRow) throw new Error("Profile not found");

  const profile = mapProfile(profileRow);

  const { data: logRows } = await adminClient
    .from("run_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .limit(14);

  const recentLogs = (logRows ?? []).map(mapRunLog);

  const calibrationLog = recentLogs.find((l) => l.isCalibration);
  const calibrationContext =
    calibrationLog && profileRow.calibration_prescription
      ? {
          prescription: profileRow.calibration_prescription as CalibrationPrescription,
          runDate: calibrationLog.date,
        }
      : undefined;

  const { system, user } = buildPrompt(
    profile,
    recentLogs.length > 0 ? recentLogs : [],
    calibrationContext
  );

  const response = await anthropic.messages.parse({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: user }],
    output_config: { format: zodOutputFormat(ClaudeOutputSchema) },
  });

  if (response.stop_reason === "refusal") throw new Error("Plan generation was refused");
  if (!response.parsed_output) throw new Error("Claude returned an empty response");

  const planResult = TrainingPlanSchema.safeParse({
    weeklyPlan: response.parsed_output.weeklyPlan.map((run) => ({
      ...run,
      description: run.description.slice(0, PLAN_DESCRIPTION_MAX),
    })),
    reasoning: response.parsed_output.reasoning.slice(0, PLAN_REASONING_MAX),
    generatedAt: new Date().toISOString(),
    promptVersion: PROMPT_VERSION,
  });

  if (!planResult.success) {
    console.error("Plan failed validation:", planResult.error.issues);
    throw new Error("Generated plan failed validation");
  }

  const plan = planResult.data;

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

  if (planError) throw new Error("Failed to save training plan");

  return plan;
}
