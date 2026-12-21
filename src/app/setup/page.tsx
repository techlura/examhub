import Link from "next/link";
import { AlertTriangle, CheckCircle2, Database, FileCode2, KeyRound, Shield } from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getSupabaseConfigIssue,
  getSupabaseSecretConfigIssue,
  isSupabaseConfigured,
  isSupabaseSecretConfigured,
} from "@/lib/env";

export const dynamic = "force-dynamic";

export default function SetupPage() {
  const pubConfigured = isSupabaseConfigured();
  const configIssue = getSupabaseConfigIssue();
  const adminConfigured = isSupabaseSecretConfigured();
  const secretIssue = getSupabaseSecretConfigIssue();

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <Badge variant={pubConfigured && adminConfigured ? "success" : "warning"}>
            {pubConfigured && adminConfigured ? "Configured" : "Configuration Required"}
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Database className="h-5 w-5 text-[#2563EB]" />
              TECHLURA ExamHub Environment & Database Setup
            </CardTitle>
            <CardDescription>
              Connect your Supabase project and apply the namespaced <code>examhub_*</code>{" "}
              migrations. Existing TECHLURA Internship Portal tables and certificates are never
              modified.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
                {pubConfigured ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#16A34A]" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 text-[#F59E0B]" />
                )}
                <div>
                  <p className="text-sm font-semibold">Public Supabase Keys</p>
                  <p className="text-xs text-slate-500">
                    {pubConfigured
                      ? "NEXT_PUBLIC_SUPABASE_URL & PUBLISHABLE_KEY detected."
                      : configIssue}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4">
                {adminConfigured ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#16A34A]" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 text-[#F59E0B]" />
                )}
                <div>
                  <p className="text-sm font-semibold">Server Secret Key</p>
                  <p className="text-xs text-slate-500">
                    {adminConfigured
                      ? "SUPABASE_SECRET_KEY detected for server-side grading."
                      : secretIssue || "Missing SUPABASE_SECRET_KEY in .env.local."}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <KeyRound className="h-4 w-4 text-[#2563EB]" />
                1. Configure <code>.env.local</code>
              </h3>
              <pre className="overflow-x-auto rounded-xl bg-[#0F172A] p-4 text-xs text-slate-100">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SECRET_KEY=your-supabase-secret-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_TECHLURA_UPI_ID=techlura@upi
NEXT_PUBLIC_TECHLURA_UPI_NAME=TECHLURA`}
              </pre>
            </div>

            <div className="space-y-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FileCode2 className="h-4 w-4 text-[#2563EB]" />
                2. Inspect & Run Namespaced SQL Migrations
              </h3>
              <ol className="list-inside list-decimal space-y-1.5 text-sm text-slate-600">
                <li>
                  Run <code>supabase/inspect_existing.sql</code> in Supabase SQL Editor to verify
                  existing TECHLURA tables have no collisions.
                </li>
                <li>
                  Run <code>supabase/migrations/202612210001_examhub_core_schema.sql</code>.
                </li>
                <li>
                  Run <code>supabase/migrations/202612210002_examhub_rls_and_storage.sql</code>.
                </li>
                <li>
                  Run <code>supabase/migrations/202612210003_examhub_seed_data.sql</code>.
                </li>
                <li>
                  Run <code>supabase/migrations/202612210004_examhub_grants_and_fixes.sql</code>.
                </li>
              </ol>
            </div>

            <div className="space-y-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Shield className="h-4 w-4 text-[#2563EB]" />
                3. Grant Initial Admin Access (No Public Admin Registration)
              </h3>
              <pre className="overflow-x-auto rounded-xl bg-[#0F172A] p-4 text-xs text-slate-100">
{`INSERT INTO public.examhub_user_roles (user_id, role)
SELECT id, 'super_admin'
FROM auth.users
WHERE email = 'admin@techlura.com'
ON CONFLICT DO NOTHING;`}
              </pre>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/">Return to Landing Page</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/login">Go to Login</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
