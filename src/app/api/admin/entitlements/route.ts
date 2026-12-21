import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

const entUpdateSchema = z.object({
  planId: z.string().uuid(),
  maxFreeTestsPerBranch: z.coerce.number().int().min(1).max(20),
  canAccessBranchBank: z.boolean(),
  canAccessUnitTests: z.boolean(),
  canAccessSubjectTests: z.boolean(),
  canAccessInternalTests: z.boolean(),
  canAccessSemesterModels: z.boolean(),
  canAccessNumericalTests: z.boolean(),
  canAccessCodingTests: z.boolean(),
  canAccessArrearPrep: z.boolean(),
  canAccessGrandMocks: z.boolean(),
  canAccessPyq: z.boolean(),
  canAccessPlacementPack: z.boolean(),
  canBookmarkQuestions: z.boolean(),
  canAccessFullAnalytics: z.boolean(),
});

export async function PATCH(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = entUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid entitlement settings" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const d = parsed.data;
  const { error } = await admin
    .from("examhub_plan_entitlements")
    .update({
      max_free_tests_per_branch: d.maxFreeTestsPerBranch,
      can_access_branch_bank: d.canAccessBranchBank,
      can_access_unit_tests: d.canAccessUnitTests,
      can_access_subject_tests: d.canAccessSubjectTests,
      can_access_internal_tests: d.canAccessInternalTests,
      can_access_semester_models: d.canAccessSemesterModels,
      can_access_numerical_tests: d.canAccessNumericalTests,
      can_access_coding_tests: d.canAccessCodingTests,
      can_access_arrear_prep: d.canAccessArrearPrep,
      can_access_grand_mocks: d.canAccessGrandMocks,
      can_access_pyq: d.canAccessPyq,
      can_access_placement_pack: d.canAccessPlacementPack,
      can_bookmark_questions: d.canBookmarkQuestions,
      can_access_full_analytics: d.canAccessFullAnalytics,
    })
    .eq("plan_id", d.planId);

  if (error) {
    return NextResponse.json({ error: "Failed to save entitlements" }, { status: 500 });
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "entitlements_updated",
    target_type: "plan",
    target_id: d.planId,
  });

  return NextResponse.json({ success: true });
}
