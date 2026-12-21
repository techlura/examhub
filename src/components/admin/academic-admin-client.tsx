"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface RegulationRow {
  id: string;
  code: string;
  name: string;
  institution_scope: string;
  is_active: boolean;
}

interface BranchRow {
  id: string;
  code: string;
  name: string;
  degree: "B.E." | "B.Tech.";
  is_active: boolean;
}

export function AcademicAdminClient({
  regulations,
  branches,
}: {
  regulations: RegulationRow[];
  branches: BranchRow[];
}) {
  const router = useRouter();
  const [regCode, setRegCode] = useState("");
  const [regName, setRegName] = useState("");
  const [regScope, setRegScope] = useState("Affiliated Institutions");

  const [brCode, setBrCode] = useState("");
  const [brName, setBrName] = useState("");
  const [brDegree, setBrDegree] = useState<"B.E." | "B.Tech.">("B.E.");

  const [semRegId, setSemRegId] = useState(regulations[0]?.id || "");
  const [semBranchId, setSemBranchId] = useState(branches[0]?.id || "");
  const [busy, setBusy] = useState(false);

  async function addRegulation(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/academic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "regulation",
          code: regCode,
          name: regName,
          institutionScope: regScope,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not add regulation");
        return;
      }
      toast.success("Regulation added");
      setRegCode("");
      setRegName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addBranch(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/academic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "branch",
          code: brCode,
          name: brName,
          degree: brDegree,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not add branch");
        return;
      }
      toast.success("Branch added");
      setBrCode("");
      setBrName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleBranch(b: BranchRow) {
    const res = await fetch("/api/admin/academic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "toggle_branch", id: b.id, isActive: !b.is_active }),
    });
    if (res.ok) {
      toast.success(`${b.code} ${!b.is_active ? "activated" : "deactivated"}`);
      router.refresh();
    }
  }

  async function toggleRegulation(r: RegulationRow) {
    const res = await fetch("/api/admin/academic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "toggle_regulation", id: r.id, isActive: !r.is_active }),
    });
    if (res.ok) {
      toast.success(`${r.code} ${!r.is_active ? "enabled" : "disabled"}`);
      router.refresh();
    }
  }

  async function ensureSemesters() {
    if (!semRegId || !semBranchId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/academic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "ensure_semesters",
          regulationId: semRegId,
          branchId: semBranchId,
        }),
      });
      if (res.ok) {
        toast.success("Semesters 1–8 initialized for selected regulation and branch.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Regulations */}
        <Card>
          <CardHeader>
            <CardTitle>Regulations ({regulations.length})</CardTitle>
            <CardDescription>
              Manage Anna University regulations (R2025, R2021, R2023, and custom)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={addRegulation} className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3">
              <Input
                required
                placeholder="Code (e.g. R2026)"
                value={regCode}
                onChange={(e) => setRegCode(e.target.value)}
              />
              <Input
                required
                placeholder="Full Regulation Name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
              />
              <div className="flex gap-2">
                <Input
                  required
                  placeholder="Scope"
                  value={regScope}
                  onChange={(e) => setRegScope(e.target.value)}
                />
                <Button type="submit" size="sm" disabled={busy}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {regulations.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge>{r.code}</Badge>
                      <span className="text-sm font-bold text-[#172033]">{r.name}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569]">{r.institution_scope}</p>
                  </div>
                  <Switch checked={r.is_active} onCheckedChange={() => void toggleRegulation(r)} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Semester Generator */}
        <Card>
          <CardHeader>
            <CardTitle>Semester Initialization (1–8)</CardTitle>
            <CardDescription>
              Ensure all 8 semesters exist whenever activating a new regulation or branch
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Regulation</Label>
                <select
                  value={semRegId}
                  onChange={(e) => setSemRegId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                >
                  {regulations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Branch</Label>
                <select
                  value={semBranchId}
                  onChange={(e) => setSemBranchId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#172033]"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button onClick={ensureSemesters} disabled={busy}>
              Initialize Semesters 1–8
            </Button>

            <form onSubmit={addBranch} className="space-y-3 border-t border-[#E2E8F0] pt-4">
              <p className="text-sm font-bold text-[#172033]">Add Custom Engineering Branch</p>
              <div className="grid gap-2 sm:grid-cols-4">
                <Input
                  required
                  placeholder="Code (e.g. CYBER)"
                  value={brCode}
                  onChange={(e) => setBrCode(e.target.value)}
                />
                <Input
                  required
                  className="sm:col-span-2"
                  placeholder="Branch Full Name"
                  value={brName}
                  onChange={(e) => setBrName(e.target.value)}
                />
                <select
                  value={brDegree}
                  onChange={(e) => setBrDegree(e.target.value as "B.E." | "B.Tech.")}
                  className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="B.E.">B.E.</option>
                  <option value="B.Tech.">B.Tech.</option>
                </select>
              </div>
              <Button type="submit" size="sm" disabled={busy}>
                <Plus className="h-4 w-4" /> Add Branch
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* All Branches Toggle Grid */}
      <Card>
        <CardHeader>
          <CardTitle>Engineering Branches ({branches.filter((b) => b.is_active).length} Active / {branches.length} Total)</CardTitle>
          <CardDescription>
            CSE, IT, AIDS &amp; AIML are active for launch. Enable ECE, EEE, EIE, Civil, Mechanical,
            and other programmes anytime.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {branches.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
            >
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-2">
                  <Badge variant={b.is_active ? "default" : "secondary"}>{b.code}</Badge>
                  <span className="text-xs font-semibold text-[#475569]">{b.degree}</span>
                </div>
                <p className="mt-1 truncate text-sm font-bold text-[#172033]">{b.name}</p>
              </div>
              <Switch checked={b.is_active} onCheckedChange={() => void toggleBranch(b)} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
