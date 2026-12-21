import { redirect } from "next/navigation";
import { Bookmark } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { BookmarkButton } from "@/components/exam/bookmark-button";

export default async function BookmarksPage() {
  const session = await requireAuthenticatedSession();
  const admin = createAdminSupabaseClient();
  if (!admin) redirect("/setup");

  const { data: bookmarks } = await admin
    .from("examhub_question_bookmarks")
    .select(
      "id, question_id, note, created_at, examhub_questions(prompt, explanation, difficulty, examhub_subjects(name, subject_code))"
    )
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false });

  const ent = session.entitlements;

  return (
    <DashboardShell
      userName={session.profile?.full_name || "Student"}
      userEmail={session.email}
      studentCategory={session.profile?.student_category ?? null}
      isAdmin={session.isAdmin}
      hasPremium={ent.hasActivePro || ent.hasActivePlacement}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">Bookmarked Questions</h1>
          <p className="text-sm text-[#475569]">
            Saved questions and explanations from your completed tests for fast revision.
          </p>
        </div>

        {!bookmarks || bookmarks.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No bookmarked questions yet"
            description="After submitting any exam, click Bookmark on tough questions to save them here for revision."
          />
        ) : (
          <div className="space-y-4">
            {bookmarks.map((bm) => {
              const q = Array.isArray(bm.examhub_questions)
                ? bm.examhub_questions[0]
                : bm.examhub_questions;
              const subj = Array.isArray(q?.examhub_subjects)
                ? q.examhub_subjects[0]
                : q?.examhub_subjects;
              return (
                <Card key={bm.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap gap-2">
                        {subj?.subject_code && <Badge>{subj.subject_code}</Badge>}
                        <Badge variant="outline">{subj?.name || "Subject"}</Badge>
                        {q?.difficulty && (
                          <Badge variant="secondary" className="capitalize">
                            {q.difficulty}
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="pt-2 text-base">{q?.prompt}</CardTitle>
                    </div>
                    <BookmarkButton questionId={bm.question_id} initialBookmarked={true} />
                  </CardHeader>
                  {q?.explanation && (
                    <CardContent>
                      <CardDescription className="rounded-xl border border-blue-100 bg-[#EFF6FF] p-3 text-[#172033]">
                        <strong>Explanation:</strong> {q.explanation}
                      </CardDescription>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
