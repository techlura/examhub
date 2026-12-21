import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/landing/public-page-shell";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Platform usage rules, subscription validity, UPI verification, and academic disclaimers for TECHLURA ExamHub.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <PublicPageShell>
      <article className="space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-10">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Pre-Launch Legal Review Notice:</strong> Review and finalize these terms with
          TECHLURA legal/business advisors prior to public launch.
        </div>

        <header className="space-y-2 border-b border-[#E2E8F0] pb-4">
          <h1 className="text-3xl font-extrabold text-[#172033]">Terms and Conditions</h1>
          <p className="text-sm text-[#475569]">TECHLURA ExamHub Platform Terms</p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">1. Platform Usage &amp; Accounts</h2>
          <p>
            TECHLURA ExamHub provides online practice tests, mock exams, study planning tools, and
            analytics for individual students. Accounts are strictly single-user. Automated
            scraping, sharing administrator credentials, bypassing timers or answer-key protections,
            or submitting falsified payment proofs may result in account suspension.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">
            2. Subscriptions &amp; Manual UPI Verification
          </h2>
          <p>
            Paid plans (Monthly, Quarterly, Annual, and Placement Preparation Pack) carry fixed
            validity durations (30, 90, or 365 days) counted from administrator verification. Access
            is never activated merely by uploading a screenshot; all UPI transactions are checked by
            an administrator before activation. Renewing an active same-product plan extends from
            the existing expiry timestamp.
          </p>
          <p>
            The Placement Preparation Pack is a separate product focused on placement aptitude,
            coding, and interview preparation and does not unlock semester academic branch question
            banks (which are included in Monthly, Quarterly, and Annual plans).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">
            3. Educational &amp; AI Content Disclaimers
          </h2>
          <p>
            TECHLURA ExamHub is an independent preparation platform developed by TECHLURA and is{" "}
            <strong>not officially affiliated with Anna University</strong> or any school board.
            Syllabus mapping and previous-year question verification status vary by subject and are
            labelled accordingly.
          </p>
          <p>
            AI-generated study explanations and assistant responses are supplementary educational
            aids and may contain inaccuracies; students should verify key formulas and definitions
            against official university syllabus documents.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">4. Referrals &amp; Promotional Coupons</h2>
          <p>
            Referral rewards are issued strictly as internal promotional credits after a new student
            registers through a valid referral link and completes an admin-verified eligible paid
            order. Self-referrals and duplicate multi-account claims are prohibited.
          </p>
          <p>
            For refund terms, review our{" "}
            <Link href="/refund-policy" className="font-semibold text-[#2563EB] hover:underline">
              Refund and Cancellation Policy
            </Link>
            .
          </p>
        </section>
      </article>
    </PublicPageShell>
  );
}
