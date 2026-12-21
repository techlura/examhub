import { redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseSecretConfigured } from "@/lib/env";
import { canAccessExamTier } from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ProfileClient } from "@/components/profile/profile-client";

export default async function ProfilePage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  const supabase = await createServerSupabaseClient();
  const db = isSupabaseSecretConfigured() ? createAdminSupabaseClient() ?? supabase : supabase;

  const [regsRes, branchesRes] = db
    ? await Promise.all([
        db.from("examhub_regulations").select("id, code, name").eq("is_active", true).order("sort_order"),
        db
          .from("examhub_branches")
          .select("id, code, name, degree")
          .eq("is_active", true)
          .order("sort_order"),
      ])
    : [{ data: [] }, { data: [] }];

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={canAccessExamTier("premium", session.productGrants)}
    >
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#172033]">My Profile</h1>
        <ProfileClient
          initial={{
            fullName: session.profile.full_name,
            email: session.email,
            studentCategory: session.profile.student_category,
            university: session.profile.university || "Anna University",
            regulationId: session.profile.regulation_id || regsRes.data?.[0]?.id || "",
            degree: session.profile.degree || "B.E.",
            branchId: session.profile.branch_id || branchesRes.data?.[0]?.id || "",
            currentSemester: session.profile.current_semester || 3,
            institutionName: session.profile.institution_name || "",
            classOrDegree: session.profile.class_or_degree || "",
            state: session.profile.state,
            phone: session.profile.phone || "",
            board: session.schoolProfile?.board ?? "CBSE",
            classLevel: session.schoolProfile?.class_level ?? 10,
          }}
          regulations={regsRes.data ?? []}
          branches={branchesRes.data ?? []}
        />
      </div>
    </DashboardShell>
  );
}
