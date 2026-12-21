import type { Metadata } from "next";
import { Clock, ShieldCheck } from "lucide-react";
import { PublicPageShell } from "@/components/landing/public-page-shell";
import { ContactForm } from "@/components/landing/contact-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Contact the TECHLURA ExamHub support team for Anna University syllabus requests, UPI billing questions, or account assistance.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <PublicPageShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#172033]">Contact TECHLURA ExamHub</h1>
          <p className="mt-1.5 text-sm text-[#475569]">
            Have questions about school/engineering mock exams, UPI payment verification, or branch
            coverage? Reach our support desk directly.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">TECHLURA Support Desk</CardTitle>
                <CardDescription>Official student &amp; billing assistance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-[#475569]">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                  <span>Monday – Saturday, 9:30 AM – 6:30 PM IST</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <span>
                    Include your Order Reference (e.g. TLX-...) and UTR number for billing
                    inquiries.
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="md:col-span-7">
            <CardHeader>
              <CardTitle>Send a Message</CardTitle>
              <CardDescription>Our support team replies within one business day.</CardDescription>
            </CardHeader>
            <CardContent>
              <ContactForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </PublicPageShell>
  );
}
