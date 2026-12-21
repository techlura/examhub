"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

interface AdminResultRow {
  id: string;
  attempt_id: string;
  student_name: string;
  student_email: string;
  exam_title: string;
  exam_mode: string;
  obtained_marks: number;
  total_marks: number;
  percentage: number;
  evaluated_at: string;
}

export function ResultsAdminClient({ results }: { results: AdminResultRow[] }) {
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "school" | "college">("all");

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return results.filter((r) => {
      if (modeFilter !== "all" && r.exam_mode !== modeFilter) return false;
      if (!q) return true;
      return (
        r.student_name.toLowerCase().includes(q) ||
        r.student_email.toLowerCase().includes(q) ||
        r.exam_title.toLowerCase().includes(q)
      );
    });
  }, [results, search, modeFilter]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle>Student Results ({filtered.length})</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              className="w-56 pl-9"
              placeholder="Search student or exam..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as "all" | "school" | "college")}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="all">All Modes</option>
            <option value="school">School</option>
            <option value="college">College</option>
          </select>
          <Button asChild size="sm" variant="outline">
            <a href="/api/admin/results/export">
              <Download className="h-4 w-4" /> Export CSV
            </a>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Student</th>
                <th className="py-3 pr-4">Examination</th>
                <th className="py-3 pr-4">Mode</th>
                <th className="py-3 pr-4">Marks</th>
                <th className="py-3 pr-4">Percentage</th>
                <th className="py-3 pr-4">Evaluated</th>
                <th className="py-3 text-right">Attempt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold">{r.student_name}</p>
                    <p className="text-xs text-slate-500">{r.student_email}</p>
                  </td>
                  <td className="py-3 pr-4">{r.exam_title}</td>
                  <td className="py-3 pr-4 capitalize">{r.exam_mode}</td>
                  <td className="py-3 pr-4">
                    {r.obtained_marks} / {r.total_marks}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={r.percentage >= 60 ? "success" : "warning"}>
                      {r.percentage}%
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {formatDateTime(r.evaluated_at)}
                  </td>
                  <td className="py-3 text-right">
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/results/${r.attempt_id}`}>Review</Link>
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
