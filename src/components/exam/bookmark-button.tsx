"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function BookmarkButton({
  questionId,
  initialBookmarked = false,
}: {
  questionId: string;
  initialBookmarked?: boolean;
}) {
  const [saved, setSaved] = useState(initialBookmarked);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      if (saved) {
        const res = await fetch(
          `/api/bookmarks?questionId=${encodeURIComponent(questionId)}`,
          { method: "DELETE" }
        );
        if (!res.ok) throw new Error();
        setSaved(false);
        toast.success("Removed from Bookmarks");
      } else {
        const res = await fetch("/api/bookmarks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionId }),
        });
        if (!res.ok) throw new Error();
        setSaved(true);
        toast.success("Question bookmarked for revision");
      }
    } catch {
      toast.error("Could not update bookmark");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant={saved ? "secondary" : "outline"}
      disabled={busy}
      onClick={() => void toggle()}
    >
      <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-[#2563EB] text-[#2563EB]" : ""}`} />
      {saved ? "Bookmarked" : "Bookmark"}
    </Button>
  );
}
