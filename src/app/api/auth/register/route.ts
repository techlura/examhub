import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getAppUrl,
  getSupabaseConfigIssue,
  isSupabaseSecretConfigured,
} from "@/lib/env";
import {
  buildDeterministicReferralCode,
  evaluateReferralAttribution,
} from "@/lib/growth/referrals";
import { recordFunnelEvent } from "@/lib/analytics/track-event";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`register:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many registration attempts. Retry in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid registration details" },
      { status: 400 }
    );
  }

  const configIssue = getSupabaseConfigIssue();
  if (configIssue) {
    return NextResponse.json(
      {
        error: `${configIssue} Restart the Next.js server after updating .env.local.`,
      },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable" }, { status: 503 });
  }

  const { fullName, email, password, institutionName, classOrDegree, state, phone, referralCode } =
    parsed.data;
  const emailRedirectTo = `${getAppUrl()}/auth/callback?next=/onboarding`;

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: {
        full_name: fullName,
        institution_name: institutionName || null,
        class_or_degree: classOrDegree,
        state,
        phone: phone || null,
      },
    },
  });

  if (signUpError) {
    return NextResponse.json({ error: signUpError.message }, { status: 400 });
  }

  const user = signUpData.user;
  if (!user) {
    return NextResponse.json(
      { error: "Registration could not be completed. Please try again." },
      { status: 400 }
    );
  }

  // Persist examhub_profiles & 'student' role safely without allowing admin self-registration
  const adminClient = isSupabaseSecretConfigured() ? createAdminSupabaseClient() : null;
  const writer = adminClient ?? supabase;

  const { error: profileError } = await writer.from("examhub_profiles").upsert(
    {
      id: user.id,
      full_name: fullName,
      email: email.toLowerCase(),
      institution_name: institutionName || null,
      class_or_degree: classOrDegree,
      state,
      phone: phone || null,
      account_status: "active",
      onboarding_completed: false,
    },
    { onConflict: "id" }
  );

  if (profileError && signUpData.session) {
    return NextResponse.json(
      { error: "Account created, but profile initialization failed. Contact support." },
      { status: 500 }
    );
  }

  // Assign strictly 'student' role
  await writer
    .from("examhub_user_roles")
    .upsert({ user_id: user.id, role: "student" }, { onConflict: "user_id,role" });

  // Grant free tier access baseline
  const { data: freeProduct } = await writer
    .from("examhub_products")
    .select("id")
    .eq("code", "EXAMHUB_FREE")
    .maybeSingle();

  if (freeProduct?.id) {
    await writer.from("examhub_product_access").upsert(
      {
        user_id: user.id,
        product_id: freeProduct.id,
        is_active: true,
        expires_at: null,
      },
      { onConflict: "user_id,product_id" }
    );
  }

  // Generate unique referral code for new student + attribute valid incoming referral safely
  try {
    const ownCode = buildDeterministicReferralCode(fullName, user.id);
    await writer
      .from("examhub_referral_codes")
      .upsert({ user_id: user.id, code: ownCode, is_active: true }, { onConflict: "user_id" });

    const incomingCode = (referralCode || "").trim().toUpperCase();
    if (incomingCode && adminClient) {
      const { data: codeOwner } = await adminClient
        .from("examhub_referral_codes")
        .select("user_id, code, is_active")
        .ilike("code", incomingCode)
        .eq("is_active", true)
        .maybeSingle();

      if (codeOwner && codeOwner.user_id !== user.id) {
        const [{ data: referrerProf }, { data: existingEmailRef }] = await Promise.all([
          adminClient
            .from("examhub_profiles")
            .select("email, phone")
            .eq("id", codeOwner.user_id)
            .maybeSingle(),
          adminClient
            .from("examhub_referrals")
            .select("id")
            .eq("referred_email_lower", email.trim().toLowerCase())
            .limit(1),
        ]);

        const eligibility = evaluateReferralAttribution({
          referrerId: codeOwner.user_id,
          referredUserId: user.id,
          referrerEmail: referrerProf?.email || "",
          referredEmail: email,
          referrerPhone: referrerProf?.phone ?? null,
          referredPhone: phone ?? null,
          alreadyAttributedEmail: Boolean(existingEmailRef && existingEmailRef.length > 0),
        });

        if (eligibility.eligible) {
          await adminClient.from("examhub_referrals").insert({
            referrer_id: codeOwner.user_id,
            referred_user_id: user.id,
            referral_code: codeOwner.code,
            referred_email_lower: email.trim().toLowerCase(),
            referred_phone: phone || null,
            status: "pending",
          });
        }
      }
    }

    await recordFunnelEvent(adminClient ?? writer, {
      eventName: "registration_completed",
      userId: user.id,
    });
  } catch {
    // Non-blocking if Phase 8 tables are not yet migrated
  }

  return NextResponse.json({
    success: true,
    requiresEmailVerification: !signUpData.session,
  });
}
