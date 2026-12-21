import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, CheckCircle2, Clock } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/lib/data/student-dashboard";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function MySemesterPage({
  searchParams,
}: {
  searchParams: Promise<{ sem?: string }>;
}) {
  const { sem } = await searchParams;
  const session = await requireAuthenticatedSession();
  if (!session.profile?.branch_id || !session.profile?.regulation_id) {
    redirect("/onboarding");
  }

  const activeSem = Math.min(
    8,
    Math.max(1, Number(sem) || session.profile.current_semester || 1)
  );
  const data = await getStudentDashboardData(session);
  const ent = session.entitlements;
  const semSubjects = data.branchSubjects.filter((s) => s.semester_number === activeSem);

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={ent.hasActivePro || ent.hasActivePlacement}
      academicBadge={`${session.branch?.code} • ${session.regulation?.code} • Sem ${activeSem}`}
      planBadge={ent.hasActivePro ? "Pro Plan" : "Free Plan"}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172033]">
              Semester {activeSem} Syllabus — {session.branch?.code} ({session.regulation?.code})
            </h1>
            <p className="text-sm text-[#475569]">
              Subjects are strictly filtered by your Regulation and Engineering Branch.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <Button
                key={s}
                asChild
                size="sm"
                variant={s === activeSem ? "default" : "outline"}
              >
                <Link href={`/semester?sem=${s}`}>Sem {s}</Link>
              </Button>
            ))}
          </div>
        </div>

        {semSubjects.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <CalendarDays className="mx-auto h-8 w-8 text-[#2563EB]" />
              <p className="mt-3 font-bold text-[#172033]">
                Semester {activeSem} Syllabus Pending Verification
              </p>
              <p className="mt-1 text-sm text-[#475569]">
                Official Anna University syllabus PDFs for Semester {activeSem} have not yet been
                uploaded/verified for {session.branch?.code} ({session.regulation?.code}). We never
                publish unverified subject codes.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {semSubjects.map((subj) => {
              const unitCount = data.units.filter((u) => u.subject_id === subj.id).length;
              return (
                <Card key={subj.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge>{subj.subject_code || "Subject"}</Badge>
                      <Badge
                        variant={subj.verification_status === "verified" ? "success" : "warning"}
                        className="gap-1"
                      >
                        {subj.verification_status === "verified" ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Verified Syllabus
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" /> Pending Verification
                          </>
                        )}
                      </Badge>
                    </div>
                    <CardTitle className="pt-1">{subj.name}</CardTitle>
                    <CardDescription>{subj.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
                    <span>
                      {subj.credits ? `${subj.credits} Credits • ` : ""}
                      {unitCount > 0 ? `${unitCount} Unit(s) mapped` : `${subj.unit_count} Units`}
                    </span>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/unit-practice?subjectId=${subj.id}`}>Open Units</Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
