"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

interface StudentRow {
  id: string;
  full_name: string;
  email: string;
  student_category: "school" | "college" | null;
  class_or_degree: string | null;
  state: string;
  account_status: "active" | "suspended";
  created_at: string;
  attempt_count: number;
}

export function StudentsAdminClient({ students }: { students: StudentRow[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "school" | "college">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return students.filter((s) => {
      if (categoryFilter !== "all" && s.student_category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.full_name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.class_or_degree || "").toLowerCase().includes(q)
      );
    });
  }, [students, search, categoryFilter]);

  async function toggleStatus(student: StudentRow) {
    const nextStatus = student.account_status === "active" ? "suspended" : "active";
    setBusyId(student.id);
    try {
      const res = await fetch(`/api/admin/students/${student.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountStatus: nextStatus,
          reason: nextStatus === "suspended" ? "Administrative review" : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed");
        return;
      }
      toast.success(
        `${student.full_name} ${nextStatus === "suspended" ? "suspended" : "reactivated"}`
      );
      router.refresh();
    } catch {
      toast.error("Network error updating student status");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle>Registered Students ({filtered.length})</CardTitle>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              className="w-60 pl-9"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "all" | "school" | "college")}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="all">All Categories</option>
            <option value="school">School Students</option>
            <option value="college">College Students</option>
          </select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Student</th>
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 pr-4">Class / Degree</th>
                <th className="py-3 pr-4">Attempts</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Joined</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900">{s.full_name}</p>
                    <p className="text-xs text-slate-500">{s.email}</p>
                  </td>
                  <td className="py-3 pr-4 capitalize">{s.student_category || "Unset"}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600">{s.class_or_degree || "—"}</td>
                  <td className="py-3 pr-4">{s.attempt_count}</td>
                  <td className="py-3 pr-4">
                    <Badge variant={s.account_status === "active" ? "success" : "destructive"}>
                      {s.account_status}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {formatDateTime(s.created_at)}
                  </td>
                  <td className="py-3 text-right">
                    <Button
                      size="sm"
                      variant={s.account_status === "active" ? "outline" : "success"}
                      disabled={busyId === s.id}
                      onClick={() => void toggleStatus(s)}
                    >
                      {s.account_status === "active" ? "Suspend" : "Reactivate"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
