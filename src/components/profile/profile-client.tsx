"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { indianStates } from "@/lib/validation/schemas";

interface ProfileClientProps {
  initial: {
    fullName: string;
    email: string;
    studentCategory: "school" | "college";
    university: string;
    regulationId: string;
    degree: "B.E." | "B.Tech.";
    branchId: string;
    currentSemester: number;
    institutionName: string;
    classOrDegree: string;
    state: string;
    phone: string;
    board: "CBSE" | "TN_STATE_BOARD";
    classLevel: number;
  };
  regulations: Array<{ id: string; code: string; name: string }>;
  branches: Array<{ id: string; code: string; name: string; degree: "B.E." | "B.Tech." }>;
}

export function ProfileClient({ initial, regulations, branches }: ProfileClientProps) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update profile");
        return;
      }
      toast.success(
        "Profile updated. Previous exam attempts remain linked to their original subject and syllabus."
      );
      router.refresh();
    } catch {
      toast.error("Network error updating profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Academic &amp; Student Profile</CardTitle>
        <CardDescription>
          Update your Anna University Regulation, Branch, or Semester anytime. Past attempts remain
          preserved under their original subject and syllabus.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-name">Full Name</Label>
              <Input
                id="prof-name"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-email">Email</Label>
              <Input id="prof-email" value={form.email} disabled />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-cat">Learning Mode</Label>
              <select
                id="prof-cat"
                value={form.studentCategory}
                onChange={(e) =>
                  setForm({ ...form, studentCategory: e.target.value as "school" | "college" })
                }
                className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
              >
                <option value="college">Anna University B.E. / B.Tech.</option>
                <option value="school">School Student (Classes 6–12)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-deg">Class or Degree Label</Label>
              <Input
                id="prof-deg"
                required
                value={form.classOrDegree}
                onChange={(e) => setForm({ ...form, classOrDegree: e.target.value })}
              />
            </div>
          </div>

          {form.studentCategory === "college" ? (
            <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>University</Label>
                <Input value={form.university} disabled />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-reg">Regulation</Label>
                <select
                  id="prof-reg"
                  value={form.regulationId}
                  onChange={(e) => setForm({ ...form, regulationId: e.target.value })}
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
                <Label htmlFor="prof-branch">Engineering Branch</Label>
                <select
                  id="prof-branch"
                  value={form.branchId}
                  onChange={(e) => {
                    const b = branches.find((br) => br.id === e.target.value);
                    setForm({
                      ...form,
                      branchId: e.target.value,
                      degree: b ? b.degree : form.degree,
                    });
                  }}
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
                  <Label htmlFor="prof-au-deg">Degree</Label>
                  <select
                    id="prof-au-deg"
                    value={form.degree}
                    onChange={(e) =>
                      setForm({ ...form, degree: e.target.value as "B.E." | "B.Tech." })
                    }
                    className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                  >
                    <option value="B.E.">B.E.</option>
                    <option value="B.Tech.">B.Tech.</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-sem">Semester</Label>
                  <select
                    id="prof-sem"
                    value={form.currentSemester}
                    onChange={(e) =>
                      setForm({ ...form, currentSemester: Number(e.target.value) })
                    }
                    className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="prof-board">School Board</Label>
                <select
                  id="prof-board"
                  value={form.board}
                  onChange={(e) =>
                    setForm({ ...form, board: e.target.value as "CBSE" | "TN_STATE_BOARD" })
                  }
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                >
                  <option value="CBSE">CBSE</option>
                  <option value="TN_STATE_BOARD">Tamil Nadu State Board</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-class">Class</Label>
                <select
                  id="prof-class"
                  value={form.classLevel}
                  onChange={(e) => setForm({ ...form, classLevel: Number(e.target.value) })}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                >
                  {[6, 7, 8, 9, 10, 11, 12].map((c) => (
                    <option key={c} value={c}>
                      Class {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-inst">College / School Name</Label>
              <Input
                id="prof-inst"
                value={form.institutionName}
                onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-state">State</Label>
              <select
                id="prof-state"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
              >
                {indianStates.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-phone">Phone Number (Optional)</Label>
            <Input
              id="prof-phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Academic & Profile Changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
