import { redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import { OnboardingClient } from "@/components/onboarding/onboarding-client";

export default async function OnboardingPage() {
  const session = await requireAuthenticatedSession();
  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;
  if (!db) redirect("/setup");

  const [regsRes, branchesRes] = await Promise.all([
    db.from("examhub_regulations").select("id, code, name").eq("is_active", true).order("sort_order"),
    db
      .from("examhub_branches")
      .select("id, code, name, degree")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  return (
    <OnboardingClient
      initialCategory={session.profile?.student_category ?? null}
      initialBoard={session.schoolProfile?.board ?? "CBSE"}
      initialClass={session.schoolProfile?.class_level ?? 10}
      initialRegulationId={session.profile?.regulation_id || ""}
      initialBranchId={session.profile?.branch_id || ""}
      initialDegree={session.profile?.degree || "B.E."}
      initialSemester={session.profile?.current_semester || 3}
      initialInstitution={session.profile?.institution_name || ""}
      regulations={regsRes.data ?? []}
      branches={branchesRes.data ?? []}
      userName={session.profile?.full_name || "Student"}
    />
  );
}
