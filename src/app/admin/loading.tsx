import { Loader2, ShieldCheck } from "lucide-react";

export default function AdminLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <div className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-bold text-[#172033]">TECHLURA Admin Console</h2>
        <p className="mt-1 text-xs text-[#475569]">
          Verifying administrator access and loading dashboard...
        </p>
        <Loader2 className="mt-4 h-5 w-5 animate-spin text-[#2563EB]" />
      </div>
    </div>
  );
}
