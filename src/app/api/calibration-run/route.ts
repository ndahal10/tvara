import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { adminClient } from "@/lib/supabase/admin";
import { CalibrationPrescriptionSchema } from "@/lib/schemas";

// Schema for Claude output: no .max() so Zod never fails on a slightly
// long string. Length is enforced post-parse (see DESCRIPTION_MAX /
// WHAT_TO_TRACK_MAX below). The strict CalibrationPrescriptionSchema is
// used only when saving to the DB.
const DESCRIPTION_MAX = 600;
const WHAT_TO_TRACK_MAX = 300;

const CalibrationOutputSchema = z.object({
  distanceMiles: z.number().positive().max(10),
  description: z.string(),
  whatToTrack: z.string(),
});
import type { UserProfile } from "@/lib/schemas";
import { buildCalibrationPrompt } from "@/lib/prompts";
import { withMetrics } from "@/lib/withMetrics";

const anthropic = new Anthropic();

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

async function handler(req: NextRequest) {
  const userId = await getVerifiedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profileRow, error: profileError } = await adminClient
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (profileError || !profileRow) {
    return NextResponse.json({ error: "Profile not found" }, { status: 422 });
  }

  // Return existing prescription without re-generating
  if (profileRow.calibration_prescription) {
    return NextResponse.json({ prescription: profileRow.calibration_prescription });
  }

  const profile = mapProfile(profileRow);
  const { system, user } = buildCalibrationPrompt(profile);

  let prescription;
  try {
    const response = await anthropic.messages.parse({
      model: "claude-sonnet-4-6",
      max_tokens: 450,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: user }],
      output_config: {
        format: zodOutputFormat(CalibrationOutputSchema),
      },
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return NextResponse.json({ error: "Calibration generation failed" }, { status: 502 });
    }

    const truncated = {
      ...response.parsed_output,
      description: response.parsed_output.description.slice(0, DESCRIPTION_MAX),
      whatToTrack: response.parsed_output.whatToTrack.slice(0, WHAT_TO_TRACK_MAX),
    };

    // Validate against the strict schema before saving (catches e.g. distanceMiles > 10)
    const validated = CalibrationPrescriptionSchema.safeParse(truncated);
    if (!validated.success) {
      console.error("Calibration output failed schema validation:", validated.error.issues);
      return NextResponse.json({ error: "Calibration generation failed" }, { status: 502 });
    }

    prescription = validated.data;
  } catch (err) {
    console.error("Claude calibration call failed:", err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: "Calibration generation failed" }, { status: 502 });
  }

  const { error: saveError } = await adminClient
    .from("profiles")
    .update({ calibration_prescription: prescription })
    .eq("id", userId);

  if (saveError) {
    console.error("calibration_prescription save failed:", saveError.message);
    return NextResponse.json({ error: "Failed to save calibration" }, { status: 500 });
  }

  return NextResponse.json({ prescription }, { status: 201 });
}

export const POST = withMetrics("/api/calibration-run", handler);
