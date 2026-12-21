"use client";

import { useState } from "react";
import { Briefcase, CheckCircle2, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface RegulationOption {
  id: string;
  code: string;
  name: string;
}

interface BranchOption {
  id: string;
  code: string;
  name: string;
  degree: "B.E." | "B.Tech.";
}

interface OnboardingClientProps {
  initialCategory: "school" | "college" | null;
  initialBoard: "CBSE" | "TN_STATE_BOARD";
  initialClass: number;
  initialRegulationId: string;
  initialBranchId: string;
  initialDegree: "B.E." | "B.Tech.";
  initialSemester: number;
  initialInstitution: string;
  regulations: RegulationOption[];
  branches: BranchOption[];
  userName: string;
}

export function OnboardingClient({
  initialCategory,
  initialBoard,
  initialClass,
  initialRegulationId,
  initialBranchId,
  initialDegree,
  initialSemester,
  initialInstitution,
  regulations,
  branches,
  userName,
}: OnboardingClientProps) {
  const [category, setCategory] = useState<"school" | "college">(initialCategory || "college");
  const [board, setBoard] = useState<"CBSE" | "TN_STATE_BOARD">(initialBoard);
  const [classLevel, setClassLevel] = useState<number>(initialClass);

  const [regulationId, setRegulationId] = useState<string>(
    initialRegulationId ||
      regulations.find((r) => r.code === "R2021")?.id ||
      regulations[0]?.id ||
      ""
  );
  const [branchId, setBranchId] = useState<string>(initialBranchId || branches[0]?.id || "");
  const [degree, setDegree] = useState<"B.E." | "B.Tech.">(initialDegree);
  const [currentSemester, setCurrentSemester] = useState<number>(initialSemester);
  const [institutionName, setInstitutionName] = useState<string>(initialInstitution);
  const [saving, setSaving] = useState(false);

  function handleBranchChange(nextId: string) {
    setBranchId(nextId);
    const match = branches.find((b) => b.id === nextId);
    if (match) setDegree(match.degree);
  }

  async function handleContinue() {
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentCategory: category,
          board: category === "school" ? board : undefined,
          classLevel: category === "school" ? classLevel : undefined,
          university: category === "college" ? "Anna University" : undefined,
          regulationId: category === "college" ? regulationId : undefined,
          degree: category === "college" ? degree : undefined,
          branchId: category === "college" ? branchId : undefined,
          currentSemester: category === "college" ? currentSemester : undefined,
          institutionName: institutionName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save academic profile");
        return;
      }
      toast.success(
        `Welcome, ${userName}! Your personalized ${
          category === "school" ? "School" : "Anna University B.E./B.Tech."
        } dashboard is ready.`
      );
      window.location.assign(data.redirectTo || "/dashboard");
    } catch {
      toast.error("Network error while saving academic preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <Card className="w-full max-w-2xl shadow-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex justify-center text-left">
            <BrandLogo size="lg" />
          </div>
          <CardTitle className="text-2xl font-extrabold text-[#172033]">
            Complete Your Academic Setup
          </CardTitle>
          <CardDescription>
            Save your University, Regulation, Branch, and Semester once so your dashboard and tests
            personalize automatically on every login.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setCategory("college")}
              className={cn(
                "flex flex-col items-start rounded-2xl border-2 p-5 text-left transition-all cursor-pointer",
                category === "college"
                  ? "border-[#2563EB] bg-[#EFF6FF]"
                  : "border-[#E2E8F0] bg-white hover:border-slate-300"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-[#2563EB]">
                  <Briefcase className="h-5 w-5" />
                </div>
                {category === "college" && <CheckCircle2 className="h-5 w-5 text-[#2563EB]" />}
              </div>
              <p className="mt-3 text-base font-bold text-[#172033]">
                Anna University B.E. / B.Tech.
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Branch &amp; Regulation syllabus, 4 Free Branch Tests, Semester &amp; Placement Prep
              </p>
            </button>

            <button
              type="button"
              onClick={() => setCategory("school")}
              className={cn(
                "flex flex-col items-start rounded-2xl border-2 p-5 text-left transition-all cursor-pointer",
                category === "school"
                  ? "border-[#2563EB] bg-[#EFF6FF]"
                  : "border-[#E2E8F0] bg-white hover:border-slate-300"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-[#2563EB]">
                  <GraduationCap className="h-5 w-5" />
                </div>
                {category === "school" && <CheckCircle2 className="h-5 w-5 text-[#2563EB]" />}
              </div>
              <p className="mt-3 text-base font-bold text-[#172033]">School Student (6–12)</p>
              <p className="mt-1 text-xs text-[#475569]">
                CBSE &amp; Tamil Nadu State Board • Chapter &amp; mock tests
              </p>
            </button>
          </div>

          {category === "college" ? (
            <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onb-uni">University</Label>
                <Input id="onb-uni" value="Anna University" disabled />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onb-reg">Regulation *</Label>
                <select
                  id="onb-reg"
                  value={regulationId}
                  onChange={(e) => setRegulationId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                >
                  {regulations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="onb-branch">Engineering Branch *</Label>
                <select
                  id="onb-branch"
                  value={branchId}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="onb-deg">Degree *</Label>
                  <select
                    id="onb-deg"
                    value={degree}
                    onChange={(e) => setDegree(e.target.value as "B.E." | "B.Tech.")}
                    className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                  >
                    <option value="B.E.">B.E.</option>
                    <option value="B.Tech.">B.Tech.</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="onb-sem">Semester *</Label>
                  <select
                    id="onb-sem"
                    value={currentSemester}
                    onChange={(e) => setCurrentSemester(Number(e.target.value))}
                    className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="onb-col">College Name (Optional)</Label>
                <Input
                  id="onb-col"
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  placeholder="Enter your affiliated college or university campus"
                />
              </div>
            </div>
          ) : (
            <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onb-board">School Board</Label>
                <select
                  id="onb-board"
                  value={board}
                  onChange={(e) => setBoard(e.target.value as "CBSE" | "TN_STATE_BOARD")}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                >
                  <option value="CBSE">CBSE</option>
                  <option value="TN_STATE_BOARD">Tamil Nadu State Board</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="onb-class">Class</Label>
                <select
                  id="onb-class"
                  value={classLevel}
                  onChange={(e) => setClassLevel(Number(e.target.value))}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                >
                  {[6, 7, 8, 9, 10, 11, 12].map((cls) => (
                    <option key={cls} value={cls}>
                      Class {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <Button onClick={handleContinue} className="w-full" size="lg" disabled={saving}>
            {saving
              ? "Saving Academic Profile..."
              : `Continue to ${
                  category === "school" ? "School" : "Anna University"
                } Dashboard`}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
