"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface TrendPoint {
  label: string;
  percentage: number;
}

interface SubjectPoint {
  subject: string;
  accuracy: number;
}

interface WeeklyActivityPoint {
  label: string;
  tests: number;
  questionsAnswered: number;
}

interface DifficultyPoint {
  difficulty: string;
  accuracy: number;
  answered: number;
}

interface AnswerBreakdownProps {
  correct: number;
  incorrect: number;
  skipped: number;
}

interface EngagementPoint {
  label: string;
  attempts: number;
}

export function ScoreTrendChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
        Complete at least one exam to see your score progression chart here.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748B" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Line
            type="monotone"
            dataKey="percentage"
            name="Score %"
            stroke="#2563EB"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "#2563EB" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SubjectAccuracyChart({ data }: { data: SubjectPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
        Subject-wise accuracy will appear after you finish your first exam.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="subject" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="accuracy" name="Accuracy %" fill="#2563EB" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyActivityChart({ data }: { data: WeeklyActivityPoint[] }) {
  const hasActivity = data.some((d) => d.questionsAnswered > 0 || d.tests > 0);
  if (!hasActivity) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
        No test activity recorded in the last 7 days yet. Take a short 10-question quiz to start
        your learning streak.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="questionsAnswered"
            name="Questions Answered"
            fill="#2563EB"
            radius={[6, 6, 0, 0]}
          />
          <Bar dataKey="tests" name="Tests Finished" fill="#16A34A" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AnswerBreakdownChart({
  correct,
  incorrect,
  skipped,
}: AnswerBreakdownProps) {
  const total = correct + incorrect + skipped;
  if (total === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
        Correct, incorrect, and skipped question proportions will appear once you complete an exam.
      </div>
    );
  }

  const slices = [
    { name: "Correct", value: correct, color: "#16A34A" },
    { name: "Incorrect", value: incorrect, color: "#DC2626" },
    { name: "Skipped", value: skipped, color: "#F59E0B" },
  ].filter((s) => s.value > 0);

  return (
    <div className="flex h-60 flex-col items-center justify-center gap-2 sm:flex-row">
      <div className="h-52 w-full sm:w-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius={45}
              outerRadius={75}
              paddingAngle={3}
            >
              {slices.map((s) => (
                <Cell key={s.name} fill={s.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-2 text-xs font-medium text-[#172033] dark:text-slate-200">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#16A34A]" />
          <span>Correct: {correct}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#DC2626]" />
          <span>Incorrect: {incorrect}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#F59E0B]" />
          <span>Skipped: {skipped}</span>
        </div>
      </div>
    </div>
  );
}

export function DifficultyAccuracyChart({ data }: { data: DifficultyPoint[] }) {
  const hasAny = data.some((d) => d.answered > 0);
  if (!hasAny) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
        Difficulty-wise accuracy across Easy, Medium, and Hard questions will appear after
        evaluation.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="difficulty" tick={{ fontSize: 12, fill: "#64748B" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="accuracy" name="Accuracy %" fill="#2563EB" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AdminEngagementChart({ data }: { data: EngagementPoint[] }) {
  const hasAny = data.some((d) => d.attempts > 0);
  if (!hasAny) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
        No examination attempts recorded in the last 7 days yet.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748B" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="attempts" name="Exam Attempts" fill="#2563EB" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface MonthlyRevenueChartPoint {
  month: string;
  revenueInr: number;
  verifiedCount: number;
  rejectedCount: number;
  pendingCount: number;
}

export function MonthlyRevenueChart({ data }: { data: MonthlyRevenueChartPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
        Monthly verified revenue will appear once UPI payments are verified.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -5, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="revenueInr" name="Verified Revenue (₹)" fill="#16A34A" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PaymentApprovalTrendChart({ data }: { data: MonthlyRevenueChartPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
        Payment verification and rejection trends will appear here.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748B" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="verifiedCount" name="Verified" fill="#16A34A" radius={[4, 4, 0, 0]} />
          <Bar dataKey="pendingCount" name="Pending" fill="#F59E0B" radius={[4, 4, 0, 0]} />
          <Bar dataKey="rejectedCount" name="Rejected" fill="#DC2626" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GrowthCountChart({
  data,
  xKey = "label",
  barLabel = "Registrations",
  emptyText = "No registrations recorded in this period yet.",
}: {
  data: Array<Record<string, string | number>>;
  xKey?: string;
  barLabel?: string;
  emptyText?: string;
}) {
  const hasAny = data.some((d) => Number(d.count || 0) > 0);
  if (!hasAny) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569]">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="count" name={barLabel} fill="#2563EB" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FunnelStagesChart({
  data,
}: {
  data: Array<{ label: string; count: number }>;
}) {
  const hasAny = data.some((d) => d.count > 0);
  if (!hasAny) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569]">
        Funnel events will populate as visitors view landing, register, and start checkout.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis
            dataKey="label"
            interval={0}
            angle={-15}
            textAnchor="end"
            height={52}
            tick={{ fontSize: 10, fill: "#64748B" }}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="count" name="Events" fill="#2563EB" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PlanGrowthBarChart({
  data,
}: {
  data: Array<{ planName: string; activeSubscribers: number; totalSubscriptions: number }>;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 text-center text-sm font-medium text-[#475569]">
        Plan-wise customer growth will appear once paid subscriptions are activated.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="planName" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#E2E8F0",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="activeSubscribers" name="Active" fill="#16A34A" radius={[5, 5, 0, 0]} />
          <Bar dataKey="totalSubscriptions" name="Historical Total" fill="#2563EB" radius={[5, 5, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
