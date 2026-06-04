import { NextRequest, NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin";
import { PlanFeedbackSchema } from "@/lib/schemas";
import { withMetrics } from "@/lib/withMetrics";
import { sanitizeUserText } from "@/lib/sanitize";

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

async function handler(req: NextRequest) {
  const userId = await getVerifiedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = PlanFeedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid feedback", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  const rating = parsed.data.rating;
  const notes = parsed.data.notes ? sanitizeUserText(parsed.data.notes) : undefined;

  // Resolve the user's active plan id
  const { data: planRow } = await adminClient
    .from("training_plans")
    .select("id")
    .eq("user_id", userId)
    .eq("is_active", true)
    .single();

  const { error: saveError } = await adminClient.from("plan_feedback").insert({
    user_id: userId,
    plan_id: planRow?.id ?? null,
    rating,
    notes: notes ?? null,
  });

  if (saveError) {
    console.error("plan_feedback insert failed:", saveError.message);
    return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}

export const POST = withMetrics("/api/feedback", handler);
