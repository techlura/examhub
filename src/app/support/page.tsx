import { redirect } from "next/navigation";
import { HelpCircle, ShieldCheck } from "lucide-react";
import { requireAuthenticatedSession } from "@/lib/auth/session";
import { canAccessExamTier } from "@/lib/subscriptions/access";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ContactForm } from "@/components/landing/contact-form";

export default async function SupportPage() {
  const session = await requireAuthenticatedSession();
  if (!session.profile?.student_category) redirect("/onboarding");

  return (
    <DashboardShell
      userName={session.profile.full_name}
      userEmail={session.email}
      studentCategory={session.profile.student_category}
      isAdmin={session.isAdmin}
      hasPremium={canAccessExamTier("premium", session.productGrants)}
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#2563EB]" />
              Help &amp; Support
            </CardTitle>
            <CardDescription>TECHLURA ExamHub Student Assistance</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="font-semibold text-slate-900">Examination Timer &amp; Auto-Submit</p>
              <p className="mt-1 text-xs">
                Answers save continuously. If your connection drops briefly, reopen the test from
                your dashboard before the server timer expires.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="font-semibold text-slate-900">UPI Payment Verification</p>
              <p className="mt-1 text-xs">
                Manual UPI submissions are verified by TECHLURA administrators. Include your exact
                UTR / transaction reference for fastest activation.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
              Official product of TECHLURA
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Contact TECHLURA Support</CardTitle>
            <CardDescription>Submit a support ticket directly to our team.</CardDescription>
          </CardHeader>
          <CardContent>
            <ContactForm />
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
