import { notFound, redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  canStudentAccessExamination,
  type ExamAccessTier,
} from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ExamInstructionsClient } from "@/components/exam/exam-instructions-client";

export default async function ExamIntroPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const { data: exam } = await admin
    .from("examhub_examinations")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!exam || (!exam.is_published && !session.isAdmin)) {
    notFound();
  }

  const accessCheck = canStudentAccessExamination({
    exam: {
      accessTier: (exam.access_tier || "free") as ExamAccessTier,
      testCategory: exam.test_category,
      branchId: exam.branch_id,
      regulationId: exam.regulation_id,
      isFreeBranchSample: Boolean(exam.is_free_branch_sample),
    },
    studentBranchId: session.profile?.branch_id ?? null,
    studentRegulationId: session.profile?.regulation_id ?? null,
    grants: session.productGrants,
    entitlements: session.entitlements,
    isAdmin: session.isAdmin,
  });

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={session.entitlements.hasActivePro || session.entitlements.hasActivePlacement}
    >
      <ExamInstructionsClient
        exam={exam}
        hasAccess={accessCheck.allowed}
        lockReason={accessCheck.reason}
      />
    </DashboardShell>
  );
}
