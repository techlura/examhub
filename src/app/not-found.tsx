import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
        <div className="mb-4 flex justify-center">
          <BrandLogo href="/" size="md" />
        </div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Error 404</p>
        <h1 className="mt-2 text-2xl font-extrabold text-[#172033]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#475569]">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">Go to Homepage</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">Open Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
