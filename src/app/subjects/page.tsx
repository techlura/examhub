import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock, ExternalLink, FileText, Library } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function SubjectsPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.branch_id || !session.profile?.regulation_id) {
    redirect("/onboarding");
  }

  const data = await getStudentDashboardData(session);
  const ent = session.entitlements;

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={ent.hasActivePro || ent.hasActivePlacement}
      academicBadge={`${session.branch?.code} • ${session.regulation?.code}`}
      planBadge={ent.hasActivePro ? "Pro Plan" : "Free Plan"}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">
            {session.branch?.code} Subjects &amp; Official Syllabus ({session.regulation?.code})
          </h1>
          <p className="text-sm text-[#475569]">
            All subjects and uploaded Anna University syllabus PDFs for your saved regulation and
            branch.
          </p>
        </div>

        {data.syllabusDocuments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-5 w-5 text-[#2563EB]" /> Official Syllabus PDFs
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {data.syllabusDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#172033]">{doc.title}</p>
                    <p className="text-xs text-[#475569]">
                      {doc.semester_number ? `Semester ${doc.semester_number}` : "Full Regulation"}
                    </p>
                  </div>
                  {(doc.signed_url || doc.source_url) && (
                    <Button asChild size="sm" variant="outline">
                      <a
                        href={doc.signed_url || doc.source_url || "#"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open PDF <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.branchSubjects.map((subj) => (
            <Card key={subj.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge>{subj.subject_code || "Code"}</Badge>
                  <Badge variant="outline">Sem {subj.semester_number || "—"}</Badge>
                </div>
                <CardTitle className="pt-1 text-base">{subj.name}</CardTitle>
                <CardDescription className="text-xs">{subj.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 border-t border-[#E2E8F0] pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-[#475569]">
                    {subj.verification_status === "verified" ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Verified
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5 text-amber-600" /> Pending Verification
                      </>
                    )}
                  </span>
                  <span className="text-[#475569]">{subj.unit_count} Units</span>
                </div>
                <div className="flex gap-2">
                  <Button asChild size="sm" variant="outline" className="flex-1">
                    <Link href={`/unit-practice?subjectId=${subj.id}`}>
                      <Library className="h-3.5 w-3.5" /> Units
                    </Link>
                  </Button>
                  <Button asChild size="sm" className="flex-1">
                    <Link href={`/topic-practice?subjectId=${subj.id}`}>Practice</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
