"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  category: string;
  is_read: boolean;
  created_at: string;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  async function loadNotifications() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        notifications?: NotificationRow[];
        unreadCount?: number;
      };
      setNotifications(json.notifications ?? []);
      setUnreadCount(json.unreadCount ?? 0);
    } catch {
      // ignore transient network errors on passive bell poll
    }
  }

  useEffect(() => {
    void loadNotifications();
  }, []);

  async function markOneRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  }

  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    }).catch(() => {});
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#172033] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl sm:w-96">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#172033]">Notifications</span>
                {unreadCount > 0 && <Badge>{unreadCount} new</Badge>}
              </div>
              {unreadCount > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs text-[#2563EB]"
                  onClick={() => void markAllRead()}
                >
                  <CheckCheck className="mr-1 h-3.5 w-3.5" />
                  Mark all read
                </Button>
              )}
            </div>

            <div className="max-h-80 divide-y divide-[#E2E8F0] overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-[#475569]">
                  No notifications yet. Payment and subscription alerts appear here.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      if (!n.is_read) void markOneRead(n.id);
                    }}
                    className={`block w-full px-4 py-3 text-left transition hover:bg-[#F8FAFC] ${
                      !n.is_read ? "bg-[#EFF6FF]/60" : "bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#172033]">{n.title}</span>
                      {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" />}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">{n.message}</p>
                    <p className="mt-1 text-[10px] text-[#64748B]">
                      {formatDateTime(n.created_at)}
                    </p>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-right">
              <Link
                href="/subscription"
                onClick={() => setOpen(false)}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Open Subscription &amp; Billing →
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
