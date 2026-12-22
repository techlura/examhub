import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseEnv, isSupabaseConfigured } from "@/lib/env";
import { logServerEvent } from "@/lib/logging/logger";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/branch",
  "/semester",
  "/subjects",
  "/unit-practice",
  "/topic-practice",
  "/arrear-prep",
  "/bookmarks",
  "/school",
  "/college",
  "/exams",
  "/results",
  "/performance",
  "/revision",
  "/study-planner",
  "/profile",
  "/billing",
  "/subscription",
  "/referrals",
  "/offers",
  "/onboarding",
  "/admin",
  "/admin-unavailable",
];

const NOINDEX_PREFIXES = [
  ...PROTECTED_PREFIXES,
  "/api",
  "/setup",
  "/suspended",
  "/forgot-password",
  "/reset-password",
];

function applyNoIndexHeader(res: NextResponse, pathname: string): NextResponse {
  if (NOINDEX_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return res;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;
  applyNoIndexHeader(supabaseResponse, pathname);

  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  // Fast-path: if there are no Supabase auth cookies and route is public, skip remote getUser() call
  const hasSupabaseCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));

  if (!isProtected && !hasSupabaseCookie) {
    return supabaseResponse;
  }

  if (isProtected && !hasSupabaseCookie) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return applyNoIndexHeader(NextResponse.redirect(loginUrl), pathname);
  }

  const { url, publishableKey } = getPublicSupabaseEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (isProtected && !user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("redirectTo", pathname);
      return applyNoIndexHeader(NextResponse.redirect(loginUrl), pathname);
    }
  } catch (err) {
    logServerEvent({
      level: "error",
      category: "auth",
      message: err instanceof Error ? err.message : "Middleware Supabase auth check failed",
    });
  }

  return applyNoIndexHeader(supabaseResponse, pathname);
}
