import type { MetadataRoute } from "next";
import { getAppUrl } from "../lib/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl().replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/contact", "/privacy", "/terms", "/refund-policy", "/login", "/register"],
        disallow: [
          "/admin",
          "/admin/",
          "/dashboard",
          "/dashboard/",
          "/api/",
          "/billing",
          "/subscription",
          "/revision",
          "/study-planner",
          "/performance",
          "/referrals",
          "/offers",
          "/exams/",
          "/results/",
          "/profile",
          "/onboarding",
          "/branch",
          "/semester",
          "/subjects",
          "/unit-practice",
          "/topic-practice",
          "/arrear-prep",
          "/school",
          "/college",
          "/bookmarks",
          "/setup",
          "/suspended",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
