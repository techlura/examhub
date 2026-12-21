"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FileQuestion,
  FileSpreadsheet,
  Gift,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutDashboard,
  Library,
  LogOut,
  Megaphone,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  Target,
  TrendingUp,
  User,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/logo";
import { NotificationBell } from "@/components/layout/notification-bell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

interface DashboardShellProps {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  studentCategory: "school" | "college" | null;
  isAdmin: boolean;
  hasPremium: boolean;
  section?: "student" | "admin";
  academicBadge?: string | null;
  planBadge?: string | null;
}

export function DashboardShell({
  children,
  userName,
  userEmail,
  studentCategory,
  isAdmin,
  hasPremium,
  section = "student",
  academicBadge = null,
  planBadge = null,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const studentNav =
    studentCategory === "school"
      ? [
          { href: "/dashboard", label: "My Dashboard", icon: LayoutDashboard },
          { href: "/school", label: "School Hub", icon: GraduationCap },
          { href: "/dashboard/practice", label: "Practice Tests", icon: BookOpen },
          { href: "/dashboard/mocks", label: "Mock Examinations", icon: ClipboardCheck },
          { href: "/results", label: "My Results", icon: FileCheck2 },
          { href: "/revision", label: "Revision Centre", icon: RotateCcw },
          { href: "/study-planner", label: "Study Planner", icon: CalendarCheck2 },
          { href: "/performance", label: "Performance", icon: Target },
          { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
          { href: "/referrals", label: "Refer & Earn", icon: Gift },
          { href: "/offers", label: "Offers & Coupons", icon: Tag },
          { href: "/subscription", label: "My Subscription", icon: WalletCards },
          { href: "/billing", label: "Pricing Plans", icon: CreditCard },
          { href: "/profile", label: "Profile", icon: User },
          { href: "/support", label: "Help & Support", icon: HelpCircle },
        ]
      : [
          { href: "/dashboard", label: "My Dashboard", icon: LayoutDashboard },
          { href: "/branch", label: "My Branch", icon: Building2 },
          { href: "/semester", label: "My Semester", icon: CalendarDays },
          { href: "/subjects", label: "Subjects", icon: Library },
          { href: "/unit-practice", label: "Unit Practice", icon: Layers },
          { href: "/topic-practice", label: "Topic Practice", icon: BookOpen },
          { href: "/dashboard/mocks", label: "Mock Examinations", icon: ClipboardCheck },
          { href: "/arrear-prep", label: "Arrear Preparation", icon: RotateCcw },
          { href: "/college", label: "Placement Preparation", icon: Briefcase },
          { href: "/results", label: "My Results", icon: FileCheck2 },
          { href: "/revision", label: "Revision Centre", icon: RotateCcw },
          { href: "/study-planner", label: "Study Planner", icon: CalendarCheck2 },
          { href: "/performance", label: "Performance", icon: Target },
          { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
          { href: "/referrals", label: "Refer & Earn", icon: Gift },
          { href: "/offers", label: "Offers & Coupons", icon: Tag },
          { href: "/subscription", label: "My Subscription", icon: WalletCards },
          { href: "/billing", label: "Pricing Plans", icon: CreditCard },
          { href: "/profile", label: "Profile", icon: User },
        ];

  const adminNav = [
    { href: "/admin", label: "Admin Overview", icon: ShieldCheck },
    { href: "/admin/growth", label: "Growth & Funnel BI", icon: TrendingUp },
    { href: "/admin/coupons", label: "Coupons", icon: Tag },
    { href: "/admin/campaigns", label: "Campaigns", icon: Megaphone },
    { href: "/admin/academic", label: "Regulations & Branches", icon: Building2 },
    { href: "/admin/syllabus", label: "Syllabus & PDFs", icon: Library },
    { href: "/admin/questions", label: "Question Bank & Import", icon: FileQuestion },
    { href: "/admin/question-generator", label: "AI Question Generator", icon: Sparkles },
    { href: "/admin/question-review", label: "Review & Bulk Publish", icon: CheckSquare },
    { href: "/admin/coverage", label: "Content Coverage", icon: BarChart3 },
    { href: "/admin/examinations", label: "Tests & Publishing", icon: ClipboardCheck },
    { href: "/admin/students", label: "Students & Performance", icon: Users },
    { href: "/admin/results", label: "Results & Export", icon: FileSpreadsheet },
    { href: "/admin/pricing", label: "Plans & Entitlements", icon: CreditCard },
    { href: "/admin/payments", label: "Payment Verification", icon: WalletCards },
  ];

  const navItems = section === "admin" ? adminNav : studentNav;

  async function handleLogout() {
    try {
      setLoggingOut(true);
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Logged out of TECHLURA ExamHub");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out cleanly. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-[#FFFFFF] px-4 py-5">
      <div>
        <div className="mb-5 flex items-center justify-between px-1">
          <BrandLogo href={section === "admin" ? "/admin" : "/dashboard"} size="sm" />
          <button
            type="button"
            className="rounded-lg p-1.5 text-[#475569] hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <p className="truncate text-sm font-bold text-[#172033]">{userName}</p>
          <p className="truncate text-xs text-[#475569]">{userEmail}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {academicBadge && <Badge variant="default">{academicBadge}</Badge>}
            <Badge variant={hasPremium ? "success" : "secondary"}>
              {planBadge || (hasPremium ? "Paid Plan" : "Free Plan")}
            </Badge>
          </div>
        </div>

        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                item.href !== "/admin" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors",
                  active
                    ? "bg-[#2563EB] text-white shadow-xs"
                    : "text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {isAdmin && (
          <div className="mt-4 border-t border-[#E2E8F0] pt-3">
            <Link
              href={section === "admin" ? "/dashboard" : "/admin"}
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl border border-blue-200 bg-[#EFF6FF] px-3 py-2 text-xs font-bold text-[#2563EB] hover:bg-blue-100/70"
            >
              <span>
                {section === "admin" ? "Switch to Student View" : "Open Admin Console"}
              </span>
              <ShieldCheck className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-[#E2E8F0] pt-3">
        <Button
          type="button"
          variant="ghost"
          className="w-full justify-start gap-2.5 text-[#475569] hover:bg-red-50 hover:text-red-600"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut className="h-4 w-4" />
          <span>{loggingOut ? "Signing out..." : "Logout"}</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172033]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 border-r border-[#E2E8F0] bg-[#FFFFFF] lg:block">
        {SidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#172033]/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 border-r border-[#E2E8F0] bg-[#FFFFFF] shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="lg:pl-68">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-[#FFFFFF]/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#172033] hover:bg-[#EFF6FF] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo href={section === "admin" ? "/admin" : "/dashboard"} size="sm" />
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#475569]">
                TECHLURA • ExamHub {academicBadge ? `• ${academicBadge}` : ""}
              </p>
              <p className="text-sm font-bold text-[#172033]">
                {section === "admin"
                  ? "Administration, Syllabus & Operations"
                  : studentCategory === "school"
                    ? "School Learning & Board Preparation"
                    : "Anna University B.E./B.Tech. & Placement Prep"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <Button asChild variant="outline" size="sm">
              <Link href={hasPremium ? "/subscription" : "/billing"}>
                {hasPremium ? "My Subscription" : "Upgrade"}
              </Link>
            </Button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
