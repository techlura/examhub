"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#home", label: "Home" },
  { href: "#school-exams", label: "School Exams" },
  { href: "#college-exams", label: "College Exams" },
  { href: "#features", label: "Features" },
  { href: "#pricing", label: "Pricing" },
  { href: "#about", label: "About TECHLURA" },
];

export function LandingNavbar({ configured }: { configured: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>("#home");

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash) {
        setActiveHref(window.location.hash);
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 shadow-xs backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo href="/" size="md" />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 text-sm font-semibold lg:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setActiveHref(item.href)}
                className={cn(
                  "whitespace-nowrap rounded-lg px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]",
                  isActive
                    ? "bg-[#EFF6FF] text-[#2563EB]"
                    : "text-[#172033] hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {!configured && (
            <Button asChild variant="outline" size="sm">
              <Link href="/setup">Setup Guide</Link>
            </Button>
          )}
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild size="sm" className="px-4 font-bold">
            <Link href="/register">Get Started</Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#172033] hover:bg-[#EFF6FF] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] lg:hidden"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-[#FFFFFF] px-4 py-4 shadow-md lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    setActiveHref(item.href);
                    setMobileOpen(false);
                  }}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-sm font-semibold",
                    isActive
                      ? "bg-[#EFF6FF] text-[#2563EB]"
                      : "text-[#172033] hover:bg-[#F8FAFC] hover:text-[#2563EB]"
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E2E8F0] pt-4">
            {!configured && (
              <Button asChild variant="outline" className="w-full">
                <Link href="/setup" onClick={() => setMobileOpen(false)}>
                  Setup Guide
                </Link>
              </Button>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <Button asChild variant="outline" className="w-full">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  Login
                </Link>
              </Button>
              <Button asChild className="w-full font-bold">
                <Link href="/register" onClick={() => setMobileOpen(false)}>
                  Get Started
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
