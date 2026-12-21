import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  compact?: boolean;
  showProductBadge?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  darkText?: boolean;
}

export function BrandLogo({
  href = "/",
  compact = false,
  showProductBadge = true,
  size = "md",
  className,
  darkText = true,
}: BrandLogoProps) {
  const imgSizeClass =
    size === "lg" ? "h-12 w-12" : size === "sm" ? "h-9 w-9" : "h-11 w-11";

  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-3 group shrink-0", className)}
    >
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-xs ring-1 ring-[#E2E8F0] transition-transform group-hover:scale-[1.02]",
          imgSizeClass
        )}
      >
        <Image
          src="/techlura-logo.png"
          alt="TECHLURA official logo"
          width={48}
          height={48}
          priority
          className="h-full w-full object-contain p-0.5"
        />
      </div>

      {!compact && (
        <div className="flex flex-col justify-center leading-none">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "font-extrabold tracking-[0.04em]",
                size === "sm" ? "text-lg" : "text-xl sm:text-[22px]",
                darkText ? "text-[#172033]" : "text-white"
              )}
            >
              TECHLURA
            </span>
            {showProductBadge && (
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-[11px] font-bold tracking-[0.01em]",
                  darkText
                    ? "bg-[#EFF6FF] text-[#2563EB] ring-1 ring-blue-200/80"
                    : "bg-white/15 text-blue-100 ring-1 ring-white/25"
                )}
              >
                ExamHub
              </span>
            )}
          </div>
          <span
            className={cn(
              "mt-1 text-[11px] font-medium tracking-[0.02em]",
              darkText ? "text-[#475569]" : "text-slate-300"
            )}
          >
            Innovating. Promoting. Transforming.
          </span>
        </div>
      )}
    </Link>
  );
}
