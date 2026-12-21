import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/landing/public-page-shell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How TECHLURA ExamHub collects, protects, and isolates student account, examination, and payment verification records.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPolicyPage() {
  return (
    <PublicPageShell>
      <article className="space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-10">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Pre-Launch Legal Review Notice:</strong> This policy outlines the technical data
          handling implemented in TECHLURA ExamHub and should be reviewed by TECHLURA business or
          legal counsel before public commercial launch.
        </div>

        <header className="space-y-2 border-b border-[#E2E8F0] pb-4">
          <h1 className="text-3xl font-extrabold text-[#172033]">Privacy Policy</h1>
          <p className="text-sm text-[#475569]">
            Applies to TECHLURA ExamHub • Product of TECHLURA
          </p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">1. Information We Collect</h2>
          <p>
            When you create a student account, TECHLURA ExamHub collects your name, email address,
            state, academic mode (School Class/Board or Engineering Regulation, Branch, and
            Semester), optional institution name, and optional phone number for billing support.
          </p>
          <p>
            During examinations and study sessions, we record your submitted answers, scores,
            bookmarks, revision progress, and self-created study plans to compute your personal
            performance analytics.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">2. Payment Proof &amp; Billing Data</h2>
          <p>
            For manual UPI verification, we collect your order reference, submitted UPI transaction
            (UTR) reference, payment date, and optional screenshot proof. Payment screenshots are
            stored in a private, access-controlled storage bucket accessible only to you and
            authorized administrators via short-lived signed URLs.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">3. Student Data Isolation</h2>
          <p>
            Database Row Level Security (RLS) ensures students can only read and manage their own
            profiles, exam attempts, results, study plans, and payment requests. Referral displays
            anonymize referred student labels so private emails and phone numbers are never shared.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">
            4. AI-Assisted Study Explanations
          </h2>
          <p>
            When you invoke the optional AI Learning Assistant, relevant syllabus context or your
            completed question prompt is sent server-side to configure AI models without exposing
            your personal contact details or private payment records.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">5. Contact &amp; Data Requests</h2>
          <p>
            For account updates, corrections, or privacy requests, reach out via our{" "}
            <Link href="/contact" className="font-semibold text-[#2563EB] hover:underline">
              Contact Page
            </Link>
            .
          </p>
        </section>
      </article>
    </PublicPageShell>
  );
}
