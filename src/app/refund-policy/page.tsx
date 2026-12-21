import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/landing/public-page-shell";

export const metadata: Metadata = {
  title: "Refund and Cancellation Policy",
  description:
    "Subscription cancellation rules, duplicate UPI transfer handling, and refund eligibility on TECHLURA ExamHub.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <PublicPageShell>
      <article className="space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-10">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Pre-Launch Legal Review Notice:</strong> Adjust payout/refund timelines with
          TECHLURA finance/legal leadership prior to launch.
        </div>

        <header className="space-y-2 border-b border-[#E2E8F0] pb-4">
          <h1 className="text-3xl font-extrabold text-[#172033]">
            Refund and Cancellation Policy
          </h1>
          <p className="text-sm text-[#475569]">TECHLURA ExamHub Digital Subscriptions</p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">1. Pre-Purchase Evaluation</h2>
          <p>
            Every student receives 4 free branch sample tests on the Free Plan (₹0) to test the
            examination interface, explanations, and analytics before purchasing any paid plan.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">2. Subscription Refunds</h2>
          <p>
            Once a manual UPI payment has been verified and digital access is activated for your
            account, subscription fees are generally non-refundable because digital question banks
            and mock tests become immediately accessible.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">
            3. Duplicate Payments or Failed Verification
          </h2>
          <p>
            If you accidentally transferred money twice via UPI for the same order, paid an
            incorrect amount that resulted in payment rejection, or experienced a verified technical
            billing error where subscription access was not provisioned, please report the order
            reference and UTR number through our{" "}
            <Link href="/contact" className="font-semibold text-[#2563EB] hover:underline">
              Contact Page
            </Link>{" "}
            so our team can verify and resolve it.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[#475569]">
          <h2 className="text-lg font-bold text-[#172033]">4. Cancellation &amp; Expiry</h2>
          <p>
            Subscriptions use fixed-duration passes (30, 90, or 365 days) with manual UPI renewal —
            there is no automatic recurring auto-debit on your bank account or UPI mandate. When a
            plan expires, your account reverts cleanly to the Free Plan while keeping your test
            results and history intact.
          </p>
        </section>
      </article>
    </PublicPageShell>
  );
}
