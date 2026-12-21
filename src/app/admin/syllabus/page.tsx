import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminDbErrorCard } from "@/components/admin/admin-db-error";
import { SyllabusAdminClient } from "@/components/admin/syllabus-admin-client";

export default async function AdminSyllabusPage() {
  const session = await requireAdminSession();
  if (session.dbError) {
    return (
      <DashboardShell
        userName={session.profile?.full_name || "Admin"}
        userEmail={session.email}
        studentCategory={session.profile?.student_category ?? null}
        isAdmin={true}
        hasPremium={true}
        section="admin"
      >
        <AdminDbErrorCard error={session.dbError} />
      </DashboardShell>
    );
  }
  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const [regsRes, branchesRes, subjRes, unitsRes, topicsRes, qRes, docsRes] = await Promise.all([
    admin.from("examhub_regulations").select("id, code, name").order("sort_order"),
    admin.from("examhub_branches").select("id, code, name").order("sort_order"),
    admin
      .from("examhub_subjects")
      .select("*")
      .not("branch_id", "is", null)
      .order("semester_number")
      .order("subject_code"),
    admin.from("examhub_units").select("*").order("unit_number"),
    admin.from("examhub_topics").select("*").order("sort_order"),
    admin.from("examhub_questions").select("subject_id"),
    admin.from("examhub_syllabus_documents").select("*").order("created_at", { ascending: false }),
  ]);

  const regMap = new Map((regsRes.data ?? []).map((r) => [r.id, r.code]));
  const brMap = new Map((branchesRes.data ?? []).map((b) => [b.id, b.code]));

  const qCountBySubj = new Map<string, number>();
  for (const q of qRes.data ?? []) {
    qCountBySubj.set(q.subject_id, (qCountBySubj.get(q.subject_id) ?? 0) + 1);
  }

  const unitCountBySubj = new Map<string, number>();
  for (const u of unitsRes.data ?? []) {
    unitCountBySubj.set(u.subject_id, (unitCountBySubj.get(u.subject_id) ?? 0) + 1);
  }

  const subjects = (subjRes.data ?? []).map((s) => ({
    id: s.id,
    subject_code: s.subject_code,
    name: s.name,
    regulation_id: s.regulation_id,
    branch_id: s.branch_id,
    semester_number: s.semester_number,
    unit_count: s.unit_count ?? 5,
    verification_status: s.verification_status ?? "pending_verification",
    syllabus_source: s.syllabus_source,
    academic_year: s.academic_year ?? null,
    branch_code: brMap.get(s.branch_id) || "—",
    regulation_code: regMap.get(s.regulation_id) || "—",
    question_count: qCountBySubj.get(s.id) ?? 0,
    mapped_units: unitCountBySubj.get(s.id) ?? 0,
  }));

  const documents = await Promise.all(
    (docsRes.data ?? []).map(async (d) => {
      let signedUrl: string | null = null;
      if (d.storage_path) {
        const { data: signed } = await admin.storage
          .from("examhub-syllabus-pdfs")
          .createSignedUrl(d.storage_path, 3600);
        signedUrl = signed?.signedUrl ?? null;
      }
      return {
        id: d.id,
        title: d.title,
        regulation_id: d.regulation_id,
        branch_id: d.branch_id,
        semester_number: d.semester_number,
        subject_id: d.subject_id ?? null,
        academic_year: d.academic_year ?? null,
        source_url: d.source_url,
        signed_url: signedUrl,
        verification_status: d.verification_status,
        extraction_status: d.extraction_status ?? "none",
        extracted_payload: d.extracted_payload ?? null,
        review_notes: d.review_notes ?? null,
        branch_code: brMap.get(d.branch_id) || "—",
        regulation_code: regMap.get(d.regulation_id) || "—",
      };
    })
  );

  return (
    <DashboardShell
      userName={session.profile?.full_name || "Admin"}
      userEmail={session.email}
      studentCategory={session.profile?.student_category ?? null}
      isAdmin={true}
      hasPremium={true}
      section="admin"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">
            Official Academic Syllabus Management
          </h1>
          <p className="text-sm text-[#475569]">
            Manage R2021, R2023, and R2025 subjects across all branches and semesters 1–8, upload
            official PDFs with preview/download, and review extracted units &amp; topics before
            marking anything verified.
          </p>
        </div>
        <SyllabusAdminClient
          regulations={regsRes.data ?? []}
          branches={branchesRes.data ?? []}
          subjects={subjects}
          units={unitsRes.data ?? []}
          topics={topicsRes.data ?? []}
          documents={documents}
        />
      </div>
    </DashboardShell>
  );
}
