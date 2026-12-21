import Link from "next/link";
import { AlertTriangle, Database } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function AdminDbErrorCard({ error }: { error: string }) {
  return (
    <Card className="border-amber-300 bg-[#FFFFFF]">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-lg text-[#172033]">
              Database Permission or Migration Required
            </CardTitle>
            <CardDescription>
              Authentication succeeded, but querying the ExamHub database returned an error.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800">
          {error}
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#475569]">
          <p className="flex items-center gap-2 font-bold text-[#172033]">
            <Database className="h-4 w-4 text-[#2563EB]" /> How to resolve this in Supabase SQL
            Editor
          </p>
          <ol className="mt-2 list-inside list-decimal space-y-1.5 text-xs sm:text-sm">
            <li>
              Run <code>supabase/migrations/202612210004_examhub_grants_and_fixes.sql</code> to grant
              required privileges on <code>examhub_*</code> tables to <code>service_role</code> and{" "}
              <code>authenticated</code>.
            </li>
            <li>
              Confirm your account has <code>super_admin</code> or <code>admin</code> in{" "}
              <code>public.examhub_user_roles</code>.
            </li>
          </ol>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/admin">Retry Admin Dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/setup">Open Setup Guide</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
