import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuthenticatedSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminUnavailablePage() {
  const session = await requireAuthenticatedSession();

  if (session.roleVerified && session.isAdmin) {
    redirect("/admin");
  }

  if (session.roleVerified && !session.isAdmin) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <Card className="w-full max-w-md border-[#E2E8F0] bg-[#FFFFFF] text-center shadow-sm">
        <CardHeader>
          <div className="mx-auto mb-3 flex justify-center text-left">
            <BrandLogo size="lg" />
          </div>
          <div className="mx-auto mt-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <CardTitle className="mt-2 text-xl text-[#172033]">
            Service Temporarily Unavailable
          </CardTitle>
          <CardDescription className="text-[#475569]">
            We could not verify administrator access with the server right now. If you are an
            authorized administrator, please try again shortly.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/admin">Retry</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
