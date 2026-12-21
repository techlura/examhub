"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [studentType, setStudentType] = useState<"school" | "college" | "parent" | "institution">(
    "school"
  );
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, studentType, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not submit message");
        return;
      }
      toast.success(data.message || "Message submitted!");
      setFullName("");
      setEmail("");
      setMessage("");
    } catch {
      toast.error("Network error while sending message.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Full Name</Label>
          <Input
            id="contact-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ananya Krishnan"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-email">Email Address</Label>
          <Input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@example.com"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contact-type">I am a</Label>
        <select
          id="contact-type"
          value={studentType}
          onChange={(e) =>
            setStudentType(e.target.value as "school" | "college" | "parent" | "institution")
          }
          className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        >
          <option value="school">School Student (Classes 6–12)</option>
          <option value="college">College / Placement Candidate</option>
          <option value="parent">Parent / Guardian</option>
          <option value="institution">School / College Institution</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contact-msg">Message</Label>
        <Textarea
          id="contact-msg"
          required
          minLength={10}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask about syllabus coverage, college placement packs, or institutional onboarding..."
        />
      </div>
      <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
        <Send className="h-4 w-4" />
        {submitting ? "Sending..." : "Send Inquiry"}
      </Button>
    </form>
  );
}
