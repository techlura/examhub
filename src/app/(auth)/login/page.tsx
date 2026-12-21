"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validation/schemas";

function LoginFormInner() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Invalid credentials");
      return;
    }

    setLoading(true);
    setStatusMessage("Signing in...");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        toast.error(error.message);
        setStatusMessage(null);
        setLoading(false);
        return;
      }

      setStatusMessage("Verifying role and loading dashboard...");
      const requestedRedirect =
        new URLSearchParams(window.location.search).get("redirectTo") || "";

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      try {
        const res = await fetch(
          `/api/auth/post-login?redirectTo=${encodeURIComponent(requestedRedirect)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "Unable to verify your account role.");
          setStatusMessage(null);
          setLoading(false);
          return;
        }

        toast.success("Welcome back to TECHLURA ExamHub");
        window.location.assign(data.redirectTo || "/dashboard");
      } catch (fetchErr) {
        if (fetchErr instanceof Error && fetchErr.name === "AbortError") {
          toast.error("Role verification timed out. Please try again.");
        } else {
          toast.error("Could not verify account role after login.");
        }
        setStatusMessage(null);
        setLoading(false);
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to sign in right now.";
      toast.error(msg);
      setStatusMessage(null);
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-md">
      <CardHeader className="space-y-1 text-center">
        <div className="mx-auto mb-3 flex justify-center text-left">
          <BrandLogo size="lg" />
        </div>
        <CardTitle className="text-2xl font-extrabold text-[#172033]">
          Sign In to Your Account
        </CardTitle>
        <CardDescription>
          Continue your school or college preparation on TECHLURA ExamHub
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-[#475569]" />
              <Input
                id="login-email"
                type="email"
                required
                className="pl-9"
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-[#475569]" />
              <Input
                id="login-password"
                type="password"
                required
                className="pl-9"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {statusMessage && (
            <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-semibold text-[#2563EB]">
              {statusMessage}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-center text-sm text-[#475569]">
          New to TECHLURA ExamHub?{" "}
          <Link href="/register" className="font-semibold text-[#2563EB] hover:underline">
            Create Student Account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-[#475569]">Loading login...</div>}>
        <LoginFormInner />
      </Suspense>
    </div>
  );
}
