"use client";

import { useEffect } from "react";
import type { FunnelEventName } from "@/lib/analytics/growth-intelligence";

export function FunnelBeacon({
  eventName,
  planCode,
}: {
  eventName: FunnelEventName;
  planCode?: string | null;
}) {
  useEffect(() => {
    try {
      const dedupKey = `examhub-ev-${eventName}-${planCode || "all"}`;
      if (window.sessionStorage.getItem(dedupKey)) return;
      window.sessionStorage.setItem(dedupKey, "1");

      let anonId = window.localStorage.getItem("examhub-anon-id");
      if (!anonId) {
        anonId =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        window.localStorage.setItem("examhub-anon-id", anonId);
      }

      void fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName,
          anonymousId: anonId,
          planCode: planCode ?? null,
        }),
      });
    } catch {
      // ignore tracking failures cleanly
    }
  }, [eventName, planCode]);

  return null;
}
