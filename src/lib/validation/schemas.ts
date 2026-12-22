import { z } from "zod";

export const indianStates = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Other",
] as const;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[0-9]/, "Include at least one number"),
  studentCategory: z.enum(["school", "college"]).optional(),
  institutionName: z.string().trim().max(150).optional().or(z.literal("")),
  classOrDegree: z.string().trim().min(1, "Class or degree is required").max(80),
  state: z.string().trim().min(2, "Please select your state").max(60),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9]{10,14})?$/, "Enter a valid 10-digit phone number")
    .optional()
    .or(z.literal("")),
  referralCode: z
    .string()
    .trim()
    .max(24)
    .regex(/^$|^[A-Za-z0-9\-]+$/, "Invalid referral code format")
    .optional()
    .or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const onboardingCategorySchema = z.object({
  studentCategory: z.enum(["school", "college"]),
  board: z.enum(["CBSE", "TN_STATE_BOARD"]).optional(),
  classLevel: z.coerce.number().int().min(6).max(12).optional(),
  university: z.string().trim().max(120).optional(),
  regulationId: z.string().uuid().optional().nullable(),
  degree: z.enum(["B.E.", "B.Tech."]).optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  currentSemester: z.coerce.number().int().min(1).max(8).optional().nullable(),
  institutionName: z.string().trim().max(150).optional(),
  classOrDegree: z.string().trim().max(80).optional(),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  studentCategory: z.enum(["school", "college"]),
  university: z.string().trim().max(120).optional(),
  regulationId: z.string().uuid().optional().nullable(),
  degree: z.enum(["B.E.", "B.Tech."]).optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  currentSemester: z.coerce.number().int().min(1).max(8).optional().nullable(),
  institutionName: z.string().trim().max(150).optional().or(z.literal("")),
  classOrDegree: z.string().trim().min(1).max(80),
  state: z.string().trim().min(2).max(60),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9]{10,14})?$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  board: z.enum(["CBSE", "TN_STATE_BOARD"]).optional(),
  classLevel: z.coerce.number().int().min(6).max(12).optional(),
});

export const questionOptionInputSchema = z.object({
  optionLabel: z.string().trim().min(1).max(4),
  optionText: z.string().trim().min(1, "Option text cannot be empty").max(1000),
  isCorrect: z.boolean(),
});

export const TEST_CATEGORY_VALUES = [
  "free_sample",
  "topic_wise",
  "unit_wise",
  "subject_wise",
  "internal_assessment",
  "semester_model",
  "numerical_challenge",
  "programming_coding",
  "arrear_prep",
  "grand_mock",
  "previous_year",
  "placement_prep",
  "school_practice",
  "school_mock",
  "mock",
] as const;

export const questionCreateSchema = z
  .object({
    subjectId: z.string().uuid("Select a valid subject"),
    chapterId: z.string().uuid().optional().nullable(),
    unitId: z.string().uuid().optional().nullable(),
    topicId: z.string().uuid().optional().nullable(),
    mode: z.enum(["school", "college"]),
    board: z.enum(["CBSE", "TN_STATE_BOARD", "ALL"]).optional().nullable(),
    classLevel: z.coerce.number().int().min(6).max(12).optional().nullable(),
    collegeDomain: z.enum(["aptitude", "programming", "placement"]).optional().nullable(),
    questionType: z
      .enum(["mcq_single", "numerical", "programming", "short_answer", "descriptive"])
      .default("mcq_single"),
    difficulty: z.enum(["easy", "medium", "hard"]),
    prompt: z.string().trim().min(5, "Question prompt is too short").max(4000),
    explanation: z.string().trim().min(2, "Provide an explanation").max(4000),
    answerText: z.string().trim().max(4000).optional().nullable(),
    solutionSteps: z.string().trim().max(4000).optional().nullable(),
    marks: z.coerce.number().positive().max(20).default(1),
    negativeMarks: z.coerce.number().min(0).max(10).default(0),
    sourceType: z.enum(["original", "ai_generated", "previous_year"]).default("original"),
    examYear: z.coerce.number().int().min(1990).max(2100).optional().nullable(),
    examSession: z.string().trim().max(40).optional().nullable(),
    sourceReference: z.string().trim().max(300).optional().nullable(),
    sourceDocumentId: z.string().uuid().optional().nullable(),
    verificationStatus: z
      .enum(["verified", "approved", "pending_verification", "pending_review"])
      .default("pending_verification"),
    isPublished: z.boolean().default(true),
    options: z.array(questionOptionInputSchema).max(6).default([]),
  })
  .refine(
    (data) =>
      data.questionType !== "mcq_single" ||
      (data.options.length >= 2 && data.options.filter((o) => o.isCorrect).length === 1),
    {
      message: "Single-choice MCQ requires at least 2 options with exactly one marked correct",
      path: ["options"],
    }
  )
  .refine(
    (data) =>
      data.questionType === "mcq_single" ||
      Boolean(data.answerText && data.answerText.trim().length > 0),
    {
      message: "Model answer is required for numerical, programming, short-answer, and descriptive questions",
      path: ["answerText"],
    }
  );

export const examinationCreateSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
  description: z.string().trim().max(1000).optional().default(""),
  mode: z.enum(["school", "college"]),
  examKind: z.enum(["practice", "topic_test", "mock", "daily_quiz", "placement_test"]),
  testCategory: z.enum(TEST_CATEGORY_VALUES).default("mock"),
  regulationId: z.string().uuid().optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  semesterNumber: z.coerce.number().int().min(1).max(8).optional().nullable(),
  board: z.enum(["CBSE", "TN_STATE_BOARD", "ALL"]).optional().nullable(),
  classLevel: z.coerce.number().int().min(6).max(12).optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  chapterId: z.string().uuid().optional().nullable(),
  unitId: z.string().uuid().optional().nullable(),
  topicId: z.string().uuid().optional().nullable(),
  durationMinutes: z.coerce.number().int().min(1).max(300),
  totalQuestions: z.coerce.number().int().min(1).max(300),
  marksPerQuestion: z.coerce.number().positive().max(20),
  negativeMarksPerWrong: z.coerce.number().min(0).max(10).default(0),
  randomizeQuestions: z.boolean().default(true),
  randomizeOptions: z.boolean().default(true),
  accessTier: z.enum(["free", "premium", "placement_pack"]).default("free"),
  isFreeBranchSample: z.boolean().default(false),
  isPublished: z.boolean().default(false),
  questionIds: z.array(z.string().uuid()).min(1, "Select at least one question"),
});

export const saveAnswerSchema = z.object({
  attemptId: z.string().uuid(),
  questionId: z.string().uuid(),
  selectedOptionId: z.string().uuid().nullable(),
  markedForReview: z.boolean().default(false),
});

export const submitAttemptSchema = z.object({
  attemptId: z.string().uuid(),
  autoSubmitted: z.boolean().optional().default(false),
});

const SAFE_COUPON_CODE_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/;
const UUID_EXACT_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_PROOF_FILENAME_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}\.(png|jpg|jpeg|webp|pdf)$/i;

/**
 * Normalizes a coupon code into trimmed uppercase while leaving character validation to Zod.
 */
export function normalizeCouponCode(raw: string | null | undefined): string {
  return (raw || "").trim().toUpperCase();
}

/**
 * Validates that a payment proof storage path is strictly scoped to `<userId>/<filename>.<ext>`
 * without path traversal, percent-encoding, backslashes, nested folders, or unsupported extensions.
 */
export function isValidPaymentProofPath(storagePath: string, userId: string): boolean {
  if (!storagePath || !userId || !UUID_EXACT_REGEX.test(userId)) {
    return false;
  }
  const trimmed = storagePath.trim();
  if (
    trimmed !== storagePath ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.includes("%") ||
    trimmed.includes("?") ||
    trimmed.includes("#") ||
    trimmed.includes("\0")
  ) {
    return false;
  }
  const segments = trimmed.split("/");
  if (segments.length !== 2) {
    return false;
  }
  const [folder, filename] = segments;
  if (folder !== userId) {
    return false;
  }
  return SAFE_PROOF_FILENAME_REGEX.test(filename);
}

export const createOrderSchema = z.object({
  planId: z.string().uuid(),
  couponCode: z
    .string()
    .trim()
    .max(32)
    .refine(
      (val) => val === "" || SAFE_COUPON_CODE_REGEX.test(val),
      "Coupon code contains invalid characters"
    )
    .optional()
    .nullable(),
  campaignId: z.string().uuid().optional().nullable(),
});

export const couponValidateSchema = z.object({
  planId: z.string().uuid(),
  couponCode: z
    .string()
    .trim()
    .min(2, "Coupon code must be at least 2 characters")
    .max(32)
    .regex(SAFE_COUPON_CODE_REGEX, "Coupon code contains invalid characters"),
});

export const couponUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  code: z
    .string()
    .trim()
    .min(3, "Coupon code must be at least 3 characters")
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, "Coupon code may only contain letters, numbers, - and _"),
  description: z.string().trim().max(300).optional().nullable(),
  discountType: z.enum(["percentage", "fixed_inr"]),
  discountValue: z.coerce.number().int().min(1).max(10000),
  maxDiscountInr: z.coerce.number().int().min(1).max(10000).optional().nullable(),
  applicablePlanCodes: z.array(z.string().trim().min(2).max(40)).default([]),
  maxTotalRedemptions: z.coerce.number().int().min(1).max(100000).optional().nullable(),
  perStudentLimit: z.coerce.number().int().min(1).max(20).default(1),
  startsAt: z.string().trim().optional().nullable(),
  expiresAt: z.string().trim().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const campaignUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens"),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(600).optional().nullable(),
  badgeText: z.string().trim().max(40).optional().nullable(),
  applicablePlanCodes: z.array(z.string().trim().min(2).max(40)).default([]),
  couponId: z.string().uuid().optional().nullable(),
  startsAt: z.string().trim().optional().nullable(),
  expiresAt: z.string().trim().optional().nullable(),
  isActive: z.boolean().default(true),
  termsAndConditions: z.string().trim().max(800).optional().nullable(),
});

export const referralSettingsSchema = z.object({
  isEnabled: z.boolean(),
  rewardAmountInr: z.coerce.number().int().min(0).max(5000),
  minPurchaseInr: z.coerce.number().int().min(0).max(50000),
});

export const analyticsEventSchema = z.object({
  eventName: z.enum([
    "landing_viewed",
    "registration_started",
    "registration_completed",
    "pricing_viewed",
    "checkout_started",
    "payment_submitted",
    "payment_approved",
    "subscription_activated",
  ]),
  anonymousId: z.string().trim().max(80).optional().nullable(),
  planCode: z.string().trim().max(40).optional().nullable(),
});

export const submitPaymentSchema = z.object({
  orderId: z.string().uuid(),
  planId: z.string().uuid().optional(),
  amountPaidInr: z.coerce.number().int().min(1).max(100000).optional(),
  paymentDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format for payment date")
    .optional(),
  transactionReference: z
    .string()
    .trim()
    .min(6, "Enter a valid UPI transaction / UTR reference (min 6 chars)")
    .max(80)
    .regex(/^[A-Za-z0-9\-_]+$/, "Reference may only contain letters, numbers, hyphens, or underscores"),
  proofStoragePath: z.string().trim().max(300).optional().nullable(),
});

export const verifyPaymentSchema = z
  .object({
    paymentId: z.string().uuid(),
    decision: z.enum(["verified", "rejected"]),
    rejectionReason: z.string().trim().max(500).optional(),
    adminNotes: z.string().trim().max(500).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.decision === "rejected" && (!val.rejectionReason || val.rejectionReason.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionReason"],
        message: "Provide a clear rejection reason (at least 5 characters).",
      });
    }
  });

export const updatePlanSchema = z.object({
  planId: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500),
  priceInr: z.coerce.number().int().min(0).max(100000),
  durationDays: z.coerce.number().int().min(1).max(3650).nullable(),
  isActive: z.boolean(),
  isVisible: z.boolean().optional(),
  features: z.array(z.string().trim().min(2).max(200)).max(15).optional(),
});

export const contactMessageSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  studentType: z.enum(["school", "college", "parent", "institution"]).optional(),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
});

export const studyPlanCreateSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
  planType: z.enum(["daily", "weekly", "exam_target"]).default("daily"),
  subjectId: z.string().uuid().optional().nullable(),
  unitId: z.string().uuid().optional().nullable(),
  topicId: z.string().uuid().optional().nullable(),
  targetDate: z.string().trim().optional().nullable(),
  targetMinutes: z.coerce.number().int().min(5).max(1440).default(45),
  targetQuestions: z.coerce.number().int().min(1).max(500).default(20),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const studyPlanUpdateSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(3).max(160).optional(),
  status: z.enum(["planned", "in_progress", "completed"]).optional(),
  targetMinutes: z.coerce.number().int().min(5).max(1440).optional(),
  targetQuestions: z.coerce.number().int().min(1).max(500).optional(),
  completedMinutes: z.coerce.number().int().min(0).max(10000).optional(),
  completedQuestions: z.coerce.number().int().min(0).max(10000).optional(),
  targetDate: z.string().trim().optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const studySessionCreateSchema = z.object({
  planId: z.string().uuid().optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  unitId: z.string().uuid().optional().nullable(),
  topicId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(3).max(160),
  plannedDate: z.string().trim().optional(),
  durationMinutes: z.coerce.number().int().min(5).max(600).default(30),
});

export const studySessionUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["planned", "completed"]),
});

export const revisionUpdateSchema = z.object({
  questionId: z.string().uuid(),
  status: z.enum(["pending", "reviewed", "mastered"]),
  incrementRetry: z.boolean().optional().default(false),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const aiAssistantRequestSchema = z.object({
  mode: z.enum([
    "explain_question",
    "explain_mistake",
    "study_concept",
    "suggest_revision",
  ]),
  questionId: z.string().uuid().optional().nullable(),
  selectedOptionId: z.string().uuid().optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  topicTitle: z.string().trim().max(200).optional().nullable(),
});
