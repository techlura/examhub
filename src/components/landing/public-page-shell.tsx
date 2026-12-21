import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function PublicPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172033]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 shadow-xs backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" size="md" />
          <nav className="hidden items-center gap-4 text-sm font-semibold text-[#475569] md:flex">
            <Link href="/" className="hover:text-[#2563EB]">
              Home
            </Link>
            <Link href="/privacy" className="hover:text-[#2563EB]">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#2563EB]">
              Terms
            </Link>
            <Link href="/refund-policy" className="hover:text-[#2563EB]">
              Refund Policy
            </Link>
            <Link href="/contact" className="hover:text-[#2563EB]">
              Contact
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">{children}</main>

      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#475569] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>TECHLURA ExamHub — An official product of TECHLURA.</p>
          <div className="flex flex-wrap gap-5 font-semibold text-[#172033]">
            <Link href="/" className="hover:text-[#2563EB]">
              Home
            </Link>
            <Link href="/privacy" className="hover:text-[#2563EB]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#2563EB]">
              Terms &amp; Conditions
            </Link>
            <Link href="/refund-policy" className="hover:text-[#2563EB]">
              Refund Policy
            </Link>
            <Link href="/contact" className="hover:text-[#2563EB]">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
