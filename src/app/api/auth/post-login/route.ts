import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  const requestedRedirect = request.nextUrl.searchParams.get("redirectTo") || "";
  const session = await getCurrentSessionContext();

  if (!session) {
    return NextResponse.json(
      { error: "Session could not be verified after login. Please try signing in again." },
      { status: 401 }
    );
  }

  if (session.dbError) {
    if (session.roleVerified && session.isAdmin) {
      return NextResponse.json(
        {
          error: `Signed in, but database verification failed: ${session.dbError}. Apply migration 202612210004_examhub_grants_and_fixes.sql in Supabase SQL Editor.`,
          redirectTo: "/admin",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        error: "Signed in, but account verification is temporarily unavailable. Please try again shortly.",
      },
      { status: 503 }
    );
  }

  if (session.profile?.account_status === "suspended") {
    return NextResponse.json({ redirectTo: "/suspended" });
  }

  // Safe internal path check
  const safeRequested =
    requestedRedirect.startsWith("/") && !requestedRedirect.startsWith("//")
      ? requestedRedirect
      : "";

  if (session.isAdmin) {
    if (safeRequested.startsWith("/admin") || !safeRequested || safeRequested === "/dashboard") {
      return NextResponse.json({ redirectTo: "/admin", isAdmin: true });
    }
    return NextResponse.json({ redirectTo: safeRequested, isAdmin: true });
  }

  if (!session.profile?.student_category) {
    return NextResponse.json({ redirectTo: "/onboarding", isAdmin: false });
  }

  if (safeRequested && !safeRequested.startsWith("/admin")) {
    return NextResponse.json({ redirectTo: safeRequested, isAdmin: false });
  }

  return NextResponse.json({ redirectTo: "/dashboard", isAdmin: false });
}
