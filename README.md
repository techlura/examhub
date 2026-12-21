# TECHLURA ExamHub

> **Practice. Perform. Progress.**  
> Official online examination and placement preparation platform by **TECHLURA** serving both **School Students (Classes 6–12)** and **College Students** inside one unified application.

---

## Core Architecture & Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling & UI:** Tailwind CSS v4, Radix UI / shadcn-style components, Lucide Icons, Sonner toasts
- **Analytics:** Recharts (score progression & subject accuracy charts)
- **Validation:** React Hook Form + Zod
- **Backend & Database:** Supabase PostgreSQL + `@supabase/ssr` Auth + Private Storage + Row Level Security (RLS)

---

## Features Implemented

1. **Public Website (`/`)**
   - Hero, Platform Features, School Mode & College Mode highlights, How It Works, Pricing Plans, Sample Development Testimonials (clearly labelled), FAQ, Contact form (`/api/contact`), and TECHLURA Footer.
2. **Authentication & Onboarding (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`)**
   - Supabase email/password auth, email verification callback (`/auth/callback`), password reset, protected middleware routes, and School vs College track onboarding.
3. **School Mode (`/school`)**
   - Classes 6–12 across **CBSE** and **Tamil Nadu State Board**
   - Subjects: Mathematics, Science, English, Social Science, Computer Science
   - Chapter-wise practice launcher, topic tests, daily quizzes, mock exams, and attempt history.
4. **College Mode (`/college`)**
   - **Aptitude:** Quantitative Aptitude, Logical Reasoning, Verbal Ability, Data Interpretation
   - **Programming:** C, Java, Python, SQL, Data Structures, OOP
   - **Placement Preparation:** Unofficial company-style practice mocks, Technical Assessments, HR & Communication drills, difficulty selection, and weak-topic identification.
5. **Server-Enforced Examination Engine (`/exams/[id]`, `/exams/attempt/[attemptId]`)**
   - Randomized question & option ordering, countdown timer synced to server `expires_at`, auto-submit on timeout, mark-for-review, question palette, continuous answer auto-save, and server-side evaluation with optional negative marking.
   - Answer keys (`is_correct`) and explanations are stripped from active attempts and protected at both API and PostgreSQL RLS layers until submission.
6. **Admin Console (`/admin/*`)**
   - Protected by server-side role checks (`examhub_user_roles`) with **no public admin registration**.
   - Student search/filter/suspend/reactivate with audit logging (`examhub_audit_logs`)
   - Question Bank CRUD + Bulk CSV Import (`/api/admin/questions/import`)
   - Examination builder, publishing controls, negative marking, and access tier configuration
   - Results inspector & CSV Export (`/api/admin/results/export`) with formula-injection protection
   - Configurable pricing plans & manual UPI Payment Verification (`/admin/payments`).
7. **Subscriptions & Manual UPI Verification (`/billing`)**
   - Plans: Free (₹0), Monthly (₹99), Quarterly (₹249), Annual (₹799), Placement Preparation Pack (₹199).
   - Generates unique order reference (`TLX-YYYYMMDD-XXXXXX`), renders TECHLURA UPI QR code, uploads optional proof to private `examhub-payment-proofs` bucket, and activates paid entitlements **only after admin verification**.

---

## Safe Supabase Setup (Preserving Existing TECHLURA Tables)

All ExamHub tables are strictly namespaced with `examhub_` so existing TECHLURA Internship Portal tables, functions, users, and certificates remain untouched.

### 1. Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SECRET_KEY=your-supabase-secret-key
NEXT_PUBLIC_APP_URL=https://examhub.yourdomain.com
NEXT_PUBLIC_TECHLURA_UPI_ID=your-business-upi-id
NEXT_PUBLIC_TECHLURA_UPI_NAME=TECHLURA
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-flash-lite-latest
CRON_SECRET=replace-with-32-char-random-secret
```

### 2. Inspect Existing Database & Apply Complete Migration Checklist

Run these scripts strictly in numerical order in your **Supabase SQL Editor**:

1. **Pre-Flight Inspection (read-only):** [`supabase/inspect_existing.sql`](./supabase/inspect_existing.sql)
2. [`supabase/migrations/202612210001_examhub_core_schema.sql`](./supabase/migrations/202612210001_examhub_core_schema.sql) — Core `examhub_*` schema
3. [`supabase/migrations/202612210002_examhub_rls_and_storage.sql`](./supabase/migrations/202612210002_examhub_rls_and_storage.sql) — RLS policies & private `examhub-payment-proofs` bucket
4. [`supabase/migrations/202612210003_examhub_seed_data.sql`](./supabase/migrations/202612210003_examhub_seed_data.sql) — Initial plans, school/college subjects & starter exams
5. [`supabase/migrations/202612210004_examhub_grants_and_fixes.sql`](./supabase/migrations/202612210004_examhub_grants_and_fixes.sql) — Explicit PostgreSQL grants
6. [`supabase/migrations/202612210005_anna_university_schema.sql`](./supabase/migrations/202612210005_anna_university_schema.sql) — Regulations, branches, semesters, units, topics & syllabus bucket
7. [`supabase/migrations/202612210006_anna_university_seed.sql`](./supabase/migrations/202612210006_anna_university_seed.sql) — Anna University regulations, branches, entitlements & R2021 starter subjects
8. [`supabase/migrations/202612210007a_cse_free_tests.sql`](./supabase/migrations/202612210007a_cse_free_tests.sql) through [`0007e_paid_branch_examinations.sql`](./supabase/migrations/202612210007e_paid_branch_examinations.sql) — CSE/IT/AIDS/AIML free sample tests & paid branch exams
9. [`supabase/migrations/202612210008_phase5_ai_pyq_and_review.sql`](./supabase/migrations/202612210008_phase5_ai_pyq_and_review.sql) — Question review workflow, PYQ verification & bulk publishing
10. [`supabase/migrations/202612210009_phase6_student_intelligence.sql`](./supabase/migrations/202612210009_phase6_student_intelligence.sql) — Study planner, revision progress & verified achievements
11. [`supabase/migrations/202612210010_phase7_monetization_and_subscriptions.sql`](./supabase/migrations/202612210010_phase7_monetization_and_subscriptions.sql) — Atomic verification RPC, renewal/price snapshots & expiry sweep RPC
12. [`supabase/migrations/202612210011_phase8_growth_referrals_coupons_bi.sql`](./supabase/migrations/202612210011_phase8_growth_referrals_coupons_bi.sql) — Referrals, coupons, campaigns & funnel telemetry

### 3. Grant Initial Admin Access

Register your admin account through normal authentication, then promote it in SQL Editor:

```sql
INSERT INTO public.examhub_user_roles (user_id, role)
SELECT id, 'super_admin'
FROM auth.users
WHERE email = 'admin@techlura.com'
ON CONFLICT DO NOTHING;
```

---

## Local Development, Verification & Deployment

```bash
# Install dependencies
npm install

# Run unit & security tests
npm test

# Typecheck & lint
npm run typecheck
npm run lint

# Build production bundle
npm run build

# Start development server
npm run dev
```

Visit `http://localhost:3000` (and `http://localhost:3000/setup` to check environment configuration status).

### Production Deployment (Vercel)

1. Push the repository to GitHub (`.env*.local` is excluded via `.gitignore`; ensure `.env.example` contains placeholders only).
2. Import the repository into Vercel.
3. Configure **all required Environment Variables** in Vercel (`Production` & `Preview` where applicable):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SECRET_KEY` (Server-only `sb_secret_...` key)
   - `NEXT_PUBLIC_APP_URL` (e.g., `https://examhub.techlura.com`)
   - `NEXT_PUBLIC_TECHLURA_UPI_ID` and `NEXT_PUBLIC_TECHLURA_UPI_NAME`
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (Server-only)
   - `CRON_SECRET` (Server-only 32+ char secret; Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` to `/api/cron/subscriptions`)
4. **Supabase Auth & Storage Configuration:**
   - In **Supabase Auth → URL Configuration**, set Site URL to `https://examhub.yourdomain.com` and add Redirect URLs: `https://examhub.yourdomain.com/auth/callback` and `https://examhub.yourdomain.com/reset-password`.
   - Confirm Storage buckets `examhub-payment-proofs` and `examhub-syllabus-pdfs` remain **private** (`public = FALSE`) and add your production origin if custom client uploads require CORS.
5. **Custom Domain & Automated Cron:**
   - Attach your custom domain in Vercel Domains with automatic HTTPS and redirect `www`/apex cleanly.
   - `vercel.json` schedules `/api/cron/subscriptions` daily at `01:00 UTC` (`0 1 * * *`) to expire elapsed subscriptions and generate deduplicated 5-day renewal reminders.
   - Monitor uptime via `GET /api/health` (returns `{ status: "ok" }` without exposing secrets).
