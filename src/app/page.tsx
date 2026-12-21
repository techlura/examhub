import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  GraduationCap,
  HelpCircle,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { LandingNavbar } from "@/components/landing/navbar";
import { FunnelBeacon } from "@/components/analytics/funnel-beacon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ContactForm } from "@/components/landing/contact-form";
import { isSupabaseConfigured, getAppUrl } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatCurrencyINR } from "@/lib/utils";

interface DisplayPlan {
  code: string;
  name: string;
  description: string;
  price_inr: number;
  duration_days: number | null;
  features: string[];
}

const DEFAULT_PLANS: DisplayPlan[] = [
  {
    code: "FREE_PLAN",
    name: "Free Plan",
    description: "Four branch-specific sample tests and basic performance summary at zero cost.",
    price_inr: 0,
    duration_days: null,
    features: [
      "Four branch-specific sample tests",
      "10 MCQs per test with explanations",
      "Basic performance summary",
    ],
  },
  {
    code: "MONTHLY_PLAN",
    name: "Monthly Plan",
    description: "Full branch question bank, unit & semester mocks, PYQs, and analytics for 30 days.",
    price_inr: 99,
    duration_days: 30,
    features: [
      "Full branch question bank",
      "Unit-wise & subject-wise practice",
      "Internal & semester model examinations",
      "Numerical, programming & verified PYQs",
      "Bookmarks & detailed analytics",
    ],
  },
  {
    code: "QUARTERLY_PLAN",
    name: "Quarterly Plan",
    description: "All Monthly benefits plus arrear preparation and grand mock exams for 90 days.",
    price_inr: 249,
    duration_days: 90,
    features: [
      "All Monthly Plan benefits",
      "Arrear preparation & revision drills",
      "Grand mock examinations",
      "Extended preparation analytics",
    ],
  },
  {
    code: "ANNUAL_PLAN",
    name: "Annual Plan",
    description: "All Quarterly benefits, Placement Preparation Pack, and annual updates for 365 days.",
    price_inr: 799,
    duration_days: 365,
    features: [
      "All Quarterly Plan benefits",
      "Includes Placement Preparation Pack",
      "Annual academic content updates",
      "365 days full access",
    ],
  },
  {
    code: "PLACEMENT_PACK",
    name: "Placement Preparation Pack",
    description: "Aptitude, logical reasoning, coding & technical interviews. Separate from semester bank.",
    price_inr: 199,
    duration_days: 90,
    features: [
      "Placement aptitude & logical reasoning",
      "C, Java, Python & SQL practice",
      "Technical interview & coding assessments",
      "Does not unlock semester question bank",
    ],
  },
];

async function getLandingPlans(): Promise<DisplayPlan[]> {
  if (!isSupabaseConfigured()) return DEFAULT_PLANS;
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return DEFAULT_PLANS;
    const { data } = await supabase
      .from("examhub_plans")
      .select("code, name, description, price_inr, duration_days, features")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (!data || data.length === 0) return DEFAULT_PLANS;
    return data.map((p) => ({
      code: p.code,
      name: p.name,
      description: p.description || "",
      price_inr: p.price_inr,
      duration_days: p.duration_days,
      features: Array.isArray(p.features) ? p.features : [],
    }));
  } catch {
    return DEFAULT_PLANS;
  }
}

export default async function HomePage() {
  const plans = await getLandingPlans();
  const configured = isSupabaseConfigured();
  const appUrl = getAppUrl();

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "TECHLURA ExamHub",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    url: appUrl,
    description:
      "Online examination and placement preparation platform by TECHLURA for Anna University engineering students and school learners (Classes 6-12).",
    publisher: {
      "@type": "Organization",
      name: "TECHLURA",
      url: appUrl,
    },
  };

  return (
    <div id="home" className="min-h-screen bg-[#F8FAFC] text-[#172033]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <FunnelBeacon eventName="landing_viewed" />
      <LandingNavbar configured={configured} />

      {/* Hero Section */}
      <section className="border-b border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="space-y-5 lg:col-span-7">
            <Badge className="gap-1.5 px-3.5 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              Official TECHLURA Learning Platform
            </Badge>
            <h1 className="text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] text-[#172033] sm:text-5xl">
              Prepare Smarter. <span className="text-[#2563EB]">Perform Better.</span>
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-[#475569] sm:text-lg">
              TECHLURA ExamHub helps school students (Classes 6–12) and college students practise
              daily, take timed mock exams, and understand every answer clearly.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg">
                <Link href="/register">
                  Start Practising Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#modes">Explore School &amp; College Modes</a>
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-5 sm:grid-cols-3">
              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E2E8F0]">
                <p className="text-base font-extrabold text-[#172033]">Classes 6–12</p>
                <p className="mt-0.5 text-xs font-medium text-[#475569]">
                  CBSE &amp; Tamil Nadu Board
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E2E8F0]">
                <p className="text-base font-extrabold text-[#172033]">College &amp; Placement</p>
                <p className="mt-0.5 text-xs font-medium text-[#475569]">
                  Aptitude, Coding &amp; Mock Tests
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] p-3.5 border border-[#E2E8F0]">
                <p className="text-base font-extrabold text-[#172033]">Instant Results</p>
                <p className="mt-0.5 text-xs font-medium text-[#475569]">
                  Clear Step-by-Step Answers
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="border-[#E2E8F0] bg-[#FFFFFF] shadow-sm">
              <CardHeader className="border-b border-[#E2E8F0] bg-[#F8FAFC] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base font-bold text-[#172033]">
                    How Every Exam Works
                  </CardTitle>
                  <Badge variant="success">Simple &amp; Timed</Badge>
                </div>
                <CardDescription>
                  Easy to use on phones, tablets, and laptops
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-3 text-sm">
                  <span className="font-semibold text-[#172033]">Live Countdown Timer</span>
                  <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#2563EB]">
                    <Clock className="h-4 w-4" /> 24:45
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <GraduationCap className="mb-1.5 h-5 w-5 text-[#2563EB]" />
                    <p className="text-sm font-bold text-[#172033]">School Students</p>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Chapter tests &amp; board mocks
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <Briefcase className="mb-1.5 h-5 w-5 text-[#2563EB]" />
                    <p className="text-sm font-bold text-[#172033]">College Students</p>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Aptitude, coding &amp; placements
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#16A34A]" /> Answers auto-save safely
                  </span>
                  <span>Free tests included</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* School Mode & College Mode Cards (HIGHEST PRIORITY) */}
      <section id="modes" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Anna University Engineering Highlight Banner */}
        <div className="mb-10 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <Badge className="font-semibold">Anna University B.E. / B.Tech. Preparation</Badge>
              <h2 className="text-2xl font-extrabold text-[#172033]">
                Personalized by Regulation, Engineering Branch &amp; Semester
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-[#475569]">
                Supports Regulations R2021, R2023, and R2025 across CSE, IT, AIDS, and AIML
                (Semesters 1–8) with unit-wise drills, semester model tests, Smart Revision Centre,
                Study Planner, Performance Analytics, and grounded AI-assisted study explanations.
              </p>
              <p className="text-xs text-[#64748B]">
                Note: Syllabus and previous-year question verification status varies by subject.
                TECHLURA ExamHub is an independent preparation platform and is not officially
                affiliated with Anna University.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button asChild size="lg">
                <Link href="/register">Start 4 Free Branch Tests</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-2xl text-center">
          <Badge className="font-semibold">Choose Your Learning Track</Badge>
          <h2 className="mt-3 text-3xl font-extrabold text-[#172033] sm:text-4xl">
            Two Dedicated Modes in One Platform
          </h2>
          <p className="mt-2.5 text-base text-[#475569]">
            Pick the mode that matches what you are studying right now. You can switch anytime in
            your profile.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* School Mode Card */}
          <Card
            id="school-exams"
            className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <CardHeader className="space-y-2.5 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <Badge>For School Learners</Badge>
                </div>
                <CardTitle className="text-2xl font-extrabold text-[#172033]">
                  School Mode
                </CardTitle>
                <CardDescription className="text-[15px] leading-relaxed text-[#475569]">
                  Prepare for school examinations with chapter-wise practice and mock tests.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 pt-0">
                <ul className="space-y-3">
                  {[
                    "Classes 6–12",
                    "CBSE and Tamil Nadu State Board",
                    "Mathematics and Science",
                    "English and Social Science",
                    "Computer Science",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#172033]"
                    >
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </div>

            <div className="p-6 pt-2">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/register">
                  Explore School Exams
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </Card>

          {/* College Mode Card */}
          <Card
            id="college-exams"
            className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <CardHeader className="space-y-2.5 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <Briefcase className="h-6 w-6" />
                  </div>
                  <Badge>For College &amp; Job Prep</Badge>
                </div>
                <CardTitle className="text-2xl font-extrabold text-[#172033]">
                  College &amp; Placement Mode
                </CardTitle>
                <CardDescription className="text-[15px] leading-relaxed text-[#475569]">
                  Improve your aptitude, programming skills, and placement readiness.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 pt-0">
                <ul className="space-y-3">
                  {[
                    "Quantitative Aptitude",
                    "Logical Reasoning",
                    "Verbal Ability",
                    "C, Java, Python and SQL",
                    "Placement Mock Tests",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-semibold text-[#172033]"
                    >
                      <Code2 className="h-5 w-5 shrink-0 text-[#2563EB]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </div>

            <div className="p-6 pt-2">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/register">
                  Explore College Exams
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </Card>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="border-y border-[#E2E8F0] bg-[#FFFFFF] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="font-semibold text-[#2563EB]">
              Why Students Love ExamHub
            </Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-[#172033] sm:text-4xl">
              Everything You Need to Practise With Confidence
            </h2>
            <p className="mt-2.5 text-base text-[#475569]">
              Clear timers, instant scoring, and helpful explanations after every test.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Clock,
                title: "Timed Exam Practice",
                desc: "A clear countdown timer helps you manage your speed and automatically submits when time is up.",
              },
              {
                icon: Lock,
                title: "Fair & Secure Scoring",
                desc: "Answers are checked safely on the server after you submit so every test stays fair.",
              },
              {
                icon: BarChart3,
                title: "Easy Progress Charts",
                desc: "See your average score, best score, and which subjects need a little more practice.",
              },
              {
                icon: Layers,
                title: "School & College Tracks",
                desc: "Separate dashboards keep school chapters and college placement topics neatly organized.",
              },
              {
                icon: BookOpen,
                title: "Step-by-Step Explanations",
                desc: "Read the correct answer and simple explanation for every question right after you finish.",
              },
              {
                icon: Award,
                title: "Start Free, Upgrade Anytime",
                desc: "Take free practice tests right away, or unlock all mock exams with an affordable student plan.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <Card
                  key={feat.title}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 hover:border-blue-200 hover:bg-[#FFFFFF] hover:shadow-sm"
                >
                  <CardHeader className="space-y-3 p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-1.5">
                      <CardTitle className="text-lg font-bold text-[#172033]">
                        {feat.title}
                      </CardTitle>
                      <CardDescription className="text-sm leading-relaxed text-[#475569]">
                        {feat.desc}
                      </CardDescription>
                    </div>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="outline" className="font-semibold text-[#2563EB]">
            How It Works
          </Badge>
          <h2 className="mt-3 text-3xl font-extrabold text-[#172033] sm:text-4xl">
            Get Started in 4 Simple Steps
          </h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "STEP 1",
              title: "Sign Up Free",
              desc: "Create your student account and choose School Mode or College Mode.",
            },
            {
              step: "STEP 2",
              title: "Pick a Subject",
              desc: "Choose your class & subject, or pick Aptitude, Coding, or Placement Prep.",
            },
            {
              step: "STEP 3",
              title: "Take Your Test",
              desc: "Answer questions at your pace with the countdown timer and review flags.",
            },
            {
              step: "STEP 4",
              title: "See Your Results",
              desc: "Check your score immediately and learn from clear answer explanations.",
            },
          ].map((s) => (
            <Card key={s.step} className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF]">
              <CardHeader className="space-y-2 p-5">
                <span className="inline-block w-fit rounded-md bg-[#EFF6FF] px-2.5 py-1 text-xs font-extrabold text-[#2563EB]">
                  {s.step}
                </span>
                <CardTitle className="text-base font-bold text-[#172033]">{s.title}</CardTitle>
                <CardDescription className="text-sm text-[#475569]">{s.desc}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="border-y border-[#E2E8F0] bg-[#FFFFFF] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="outline" className="font-semibold text-[#2563EB]">
              Free &amp; Paid Plans
            </Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-[#172033] sm:text-4xl">
              Simple, Student-Friendly Pricing
            </h2>
            <p className="mt-2.5 text-base text-[#475569]">
              Free starter tests are open to everyone. Note: Placement Preparation Pack (₹199) is
              a separate product and does not unlock semester branch question banks unless you
              choose the Annual Plan (₹799).
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {plans.map((plan) => {
              const highlighted = plan.code === "QUARTERLY_PLAN" || plan.code === "PLACEMENT_PACK";
              return (
                <Card
                  key={plan.code}
                  className={
                    highlighted
                      ? "flex flex-col justify-between border-2 border-[#2563EB] bg-[#FFFFFF] shadow-md"
                      : "flex flex-col justify-between border border-[#E2E8F0] bg-[#FFFFFF]"
                  }
                >
                  <div>
                    <CardHeader className="space-y-2 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-base font-bold text-[#172033]">
                          {plan.name}
                        </CardTitle>
                        {plan.code === "QUARTERLY_PLAN" && <Badge>Popular</Badge>}
                      </div>
                      <div className="mt-1 flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold text-[#172033]">
                          {formatCurrencyINR(plan.price_inr)}
                        </span>
                        <span className="text-xs font-medium text-[#475569]">
                          {plan.duration_days ? `/ ${plan.duration_days} days` : "/ free"}
                        </span>
                      </div>
                      <CardDescription className="text-xs leading-relaxed text-[#475569]">
                        {plan.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2.5 px-5 pb-5">
                      {plan.features.map((feat) => (
                        <div
                          key={feat}
                          className="flex items-start gap-2 text-xs font-medium text-[#172033]"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </CardContent>
                  </div>
                  <div className="p-5 pt-0">
                    <Button
                      asChild
                      variant={highlighted ? "default" : "outline"}
                      className="w-full font-bold"
                      size="sm"
                    >
                      <Link href="/register">
                        {plan.price_inr === 0 ? "Start Free" : "Choose Plan"}
                      </Link>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sample Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          <Badge variant="warning">Sample Pilot Testimonials (Development Preview)</Badge>
          <h2 className="mt-3 text-3xl font-extrabold text-[#172033] sm:text-4xl">
            Built for Everyday Student Practice
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#475569]">
            These sample cards show how student reviews appear after pilot launch.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            {
              quote:
                "Chapter-wise tests for Class 10 Mathematics and Science make revision calm and easy to follow.",
              author: "Sample School Student",
              meta: "Class 10 • CBSE Track (Sample)",
            },
            {
              quote:
                "Having timed aptitude, SQL, and Data Structures drills in one place saves hours before placements.",
              author: "Sample College Student",
              meta: "B.E. CSE • Placement Pack (Sample)",
            },
            {
              quote:
                "Reading the explanation right after finishing an exam helps me fix my mistakes immediately.",
              author: "Sample TN Board Learner",
              meta: "Class 12 • Tamil Nadu State Board (Sample)",
            },
          ].map((item) => (
            <Card key={item.author} className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF]">
              <CardContent className="space-y-4 pt-6">
                <p className="text-sm leading-relaxed text-[#172033]">&ldquo;{item.quote}&rdquo;</p>
                <div className="border-t border-[#E2E8F0] pt-3">
                  <p className="text-sm font-bold text-[#172033]">{item.author}</p>
                  <p className="text-xs font-medium text-[#475569]">{item.meta}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* About TECHLURA & FAQ */}
      <section id="about" className="border-y border-[#E2E8F0] bg-[#FFFFFF] py-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="space-y-4">
            <Badge variant="outline" className="font-semibold text-[#2563EB]">
              About TECHLURA
            </Badge>
            <h2 className="text-3xl font-extrabold text-[#172033]">
              Built by TECHLURA for Students Across India
            </h2>
            <p className="text-[15px] leading-relaxed text-[#475569]">
              TECHLURA ExamHub is an official TECHLURA product created to help school learners build
              strong subject basics and help college students prepare confidently for technical tests
              and campus placements.
            </p>
            <div className="rounded-2xl border border-blue-200 bg-[#EFF6FF] p-5 text-sm leading-relaxed text-[#172033]">
              <p className="font-bold text-[#172033]">What You Can Do Today</p>
              <p className="mt-1 text-[#475569]">
                Sign up free, pick School or College Mode, take free practice quizzes immediately,
                and upgrade via UPI whenever you want full mock exam access.
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <h3 className="flex items-center gap-2 text-xl font-extrabold text-[#172033]">
              <HelpCircle className="h-5 w-5 text-[#2563EB]" />
              Frequently Asked Questions
            </h3>
            {[
              {
                q: "Can both school and college students use ExamHub?",
                a: "Yes. After signing up, you pick School Mode (Classes 6–12, CBSE & TN State Board) or College Mode (Aptitude, Coding & Placement Prep).",
              },
              {
                q: "What is free and what needs a paid plan?",
                a: "Selected starter quizzes and free mock exams are completely free. Paid plans unlock all premium mock exams, unlimited chapter drills, and full history.",
              },
              {
                q: "How do UPI upgrades work?",
                a: "Pick a plan, scan the TECHLURA UPI QR code, and enter your transaction reference. An admin verifies your payment and activates your plan.",
              },
              {
                q: "Are placement tests official company exams?",
                a: "No. Company-style tests on TECHLURA ExamHub are unofficial practice tests made for student preparation unless stated otherwise.",
              },
            ].map((faq) => (
              <div key={faq.q} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-sm font-bold text-[#172033]">{faq.q}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#475569]">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Badge variant="outline" className="font-semibold text-[#2563EB]">
              Contact TECHLURA
            </Badge>
            <h2 className="text-3xl font-extrabold text-[#172033]">Need Help? Ask Us.</h2>
            <p className="text-[15px] leading-relaxed text-[#475569]">
              Have a question about school subjects, college placement tests, or UPI billing? Send
              us a message anytime.
            </p>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 text-sm leading-relaxed text-[#475569]">
              <p className="font-bold text-[#172033]">TECHLURA Support Desk</p>
              <p className="mt-1">Product: TECHLURA ExamHub</p>
              <p>Hours: Monday – Saturday, 9:30 AM – 6:30 PM IST</p>
            </div>
          </div>
          <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] lg:col-span-7">
            <CardHeader>
              <CardTitle>Send a Message</CardTitle>
              <CardDescription>Our support team replies within one business day.</CardDescription>
            </CardHeader>
            <CardContent>
              <ContactForm />
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer (Intentional Dark Accent Section with High Contrast) */}
      <footer className="border-t border-slate-800 bg-[#172033] text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <BrandLogo darkText={false} size="md" />
            <p className="mt-3 text-xs font-medium text-slate-300">
              An official product of TECHLURA. All rights reserved.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm font-semibold">
            <a href="#school-exams" className="text-slate-200 transition-colors hover:text-white">
              School Exams
            </a>
            <a href="#college-exams" className="text-slate-200 transition-colors hover:text-white">
              College Exams
            </a>
            <a href="#pricing" className="text-slate-200 transition-colors hover:text-white">
              Pricing
            </a>
            <Link href="/contact" className="text-slate-200 transition-colors hover:text-white">
              Contact
            </Link>
            <Link href="/privacy" className="text-slate-200 transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-slate-200 transition-colors hover:text-white">
              Terms
            </Link>
            <Link
              href="/refund-policy"
              className="text-slate-200 transition-colors hover:text-white"
            >
              Refund Policy
            </Link>
            <Link href="/login" className="text-slate-200 transition-colors hover:text-white">
              Student Login
            </Link>
            <Link href="/register" className="text-slate-200 transition-colors hover:text-white">
              Get Started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
