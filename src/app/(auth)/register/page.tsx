"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Gift } from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/logo";
import { FunnelBeacon } from "@/components/analytics/funnel-beacon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { indianStates } from "@/lib/validation/schemas";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    institutionName: "",
    classOrDegree: "",
    state: "Tamil Nadu",
    phone: "",
    referralCode: "",
  });
  const [loading, setLoading] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      setForm((prev) => ({ ...prev, referralCode: ref.trim().toUpperCase() }));
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Registration failed");
        return;
      }

      if (data.requiresEmailVerification) {
        setVerificationNotice(
          `Verification link sent to ${form.email}. Verify your email and sign in to select School or College mode.`
        );
        toast.success("Account created! Please check your email to verify.");
      } else {
        toast.success("Account created! Choose your learning mode next.");
        router.push("/onboarding");
        router.refresh();
      }
    } catch {
      toast.error("Network error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <FunnelBeacon eventName="registration_started" />
      <Card className="w-full max-w-xl shadow-md">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-3 flex justify-center text-left">
            <BrandLogo size="lg" />
          </div>
          <CardTitle className="text-2xl font-extrabold text-[#101828]">
            Create Your Student Account
          </CardTitle>
          <CardDescription>
            Register once to access School Mode (Classes 6–12) or College Placement Prep
          </CardDescription>
        </CardHeader>
        <CardContent>
          {verificationNotice ? (
            <div className="space-y-4 rounded-xl border border-green-200 bg-green-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />
              <h3 className="text-lg font-semibold text-slate-900">Verify Your Email Address</h3>
              <p className="text-sm text-slate-600">{verificationNotice}</p>
              <Button asChild className="mt-2">
                <Link href="/login">Proceed to Login</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-name">Full Name *</Label>
                  <Input
                    id="reg-name"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Karthik Subramanian"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-email">Email Address *</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="karthik@example.com"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">Password *</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Min 8 chars, 1 uppercase, 1 digit"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-class">Class or Degree *</Label>
                  <Input
                    id="reg-class"
                    required
                    value={form.classOrDegree}
                    onChange={(e) => setForm({ ...form, classOrDegree: e.target.value })}
                    placeholder="e.g., Class 10 or B.Tech CSE"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-inst">School or College Name (Optional)</Label>
                  <Input
                    id="reg-inst"
                    value={form.institutionName}
                    onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
                    placeholder="Institution name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-state">State *</Label>
                  <select
                    id="reg-state"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    {indianStates.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-phone">Phone Number (Optional — billing support)</Label>
                  <Input
                    id="reg-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-ref" className="flex items-center gap-1">
                    <Gift className="h-3.5 w-3.5 text-[#2563EB]" />
                    Referral Code (Optional)
                  </Label>
                  <Input
                    id="reg-ref"
                    value={form.referralCode}
                    onChange={(e) =>
                      setForm({ ...form, referralCode: e.target.value.toUpperCase() })
                    }
                    placeholder="e.g. TLX-AB12CD"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-500">
                After registration, you will select either <strong>School Student</strong> or{" "}
                <strong>College Student</strong> to personalize your dashboard.
              </p>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Creating Account..." : "Create Student Account"}
              </Button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-[#2563EB] hover:underline">
              Sign In
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
