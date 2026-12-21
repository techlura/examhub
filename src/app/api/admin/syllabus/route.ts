import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

const subjectSchema = z.object({
  type: z.literal("subject"),
  regulationId: z.string().uuid(),
  branchId: z.string().uuid(),
  semesterNumber: z.coerce.number().int().min(1).max(8),
  subjectCode: z.string().trim().min(2).max(30),
  name: z.string().trim().min(3).max(200),
  credits: z.coerce.number().min(0).max(12).default(3),
  unitCount: z.coerce.number().int().min(1).max(10).default(5),
  syllabusSource: z.string().trim().max(300).optional(),
  academicYear: z.string().trim().max(30).optional(),
  verificationStatus: z.enum(["verified", "pending_verification", "draft"]).default("pending_verification"),
  description: z.string().trim().max(1000).optional(),
});

const editSubjectSchema = z.object({
  type: z.literal("edit_subject"),
  subjectId: z.string().uuid(),
  subjectCode: z.string().trim().min(2).max(30),
  name: z.string().trim().min(3).max(200),
  semesterNumber: z.coerce.number().int().min(1).max(8),
  unitCount: z.coerce.number().int().min(1).max(10).default(5),
  syllabusSource: z.string().trim().max(300).optional(),
  academicYear: z.string().trim().max(30).optional(),
  verificationStatus: z.enum(["verified", "pending_verification", "draft"]),
});

const unitSchema = z.object({
  type: z.literal("unit"),
  subjectId: z.string().uuid(),
  unitNumber: z.coerce.number().int().min(1).max(10),
  title: z.string().trim().min(2).max(200),
  topicsSummary: z.string().trim().max(2000).default(""),
  learningObjectives: z.string().trim().max(1000).default(""),
  importantConcepts: z.string().trim().max(1000).default(""),
  importantFormulas: z.string().trim().max(1000).default(""),
  practicalTopics: z.string().trim().max(1000).default(""),
});

const topicSchema = z.object({
  type: z.literal("topic"),
  unitId: z.string().uuid(),
  subjectId: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  subtopics: z.string().trim().max(1000).default(""),
});

const editTopicSchema = z.object({
  type: z.literal("edit_topic"),
  topicId: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  subtopics: z.string().trim().max(1000).default(""),
});

const verifySubjectSchema = z.object({
  type: z.literal("verify_subject"),
  subjectId: z.string().uuid(),
  verificationStatus: z.enum(["verified", "pending_verification", "draft"]),
});

const verifyDocumentSchema = z.object({
  type: z.literal("verify_document"),
  documentId: z.string().uuid(),
  verificationStatus: z.enum(["verified", "pending_verification", "rejected"]),
});

const extractedSyllabusSchema = z.object({
  units: z
    .array(
      z.object({
        unitNumber: z.coerce.number().int().min(1).max(10),
        title: z.string().trim().min(2).max(200),
        topicsSummary: z.string().trim().max(2000).default(""),
        importantConcepts: z.string().trim().max(1000).default(""),
        importantFormulas: z.string().trim().max(1000).default(""),
        topics: z
          .array(
            z.object({
              title: z.string().trim().min(2).max(200),
              subtopics: z.string().trim().max(1000).default(""),
            })
          )
          .default([]),
      })
    )
    .min(1),
});

const submitExtractedSchema = z.object({
  type: z.literal("submit_extracted_syllabus"),
  documentId: z.string().uuid(),
  subjectId: z.string().uuid().optional().nullable(),
  extractedPayload: extractedSyllabusSchema,
});

const reviewExtractedSchema = z.object({
  type: z.literal("review_extracted_syllabus"),
  documentId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  applyToSubjectId: z.string().uuid().optional().nullable(),
  reviewNotes: z.string().trim().max(1000).optional(),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  const kind = (body as { type?: string })?.type;

  if (kind === "subject") {
    const parsed = subjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subject" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const slug = `au-${slugify(d.subjectCode)}-${crypto.randomUUID().slice(0, 6)}`;
    const insertData: Record<string, unknown> = {
      slug,
      name: d.name,
      subject_code: d.subjectCode.toUpperCase(),
      mode: "college",
      college_domain: "programming",
      regulation_id: d.regulationId,
      branch_id: d.branchId,
      semester_number: d.semesterNumber,
      credits: d.credits,
      unit_count: d.unitCount,
      syllabus_source: d.syllabusSource || null,
      verification_status: d.verificationStatus,
      description: d.description || null,
      is_active: true,
    };
    if (d.academicYear) insertData.academic_year = d.academicYear;

    const { data, error } = await admin
      .from("examhub_subjects")
      .insert(insertData)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, data });
  }

  if (kind === "edit_subject") {
    const parsed = editSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subject update" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const updateData: Record<string, unknown> = {
      subject_code: d.subjectCode.toUpperCase(),
      name: d.name,
      semester_number: d.semesterNumber,
      unit_count: d.unitCount,
      syllabus_source: d.syllabusSource || null,
      verification_status: d.verificationStatus,
    };
    if (d.academicYear !== undefined) updateData.academic_year = d.academicYear || null;

    const { error } = await admin
      .from("examhub_subjects")
      .update(updateData)
      .eq("id", d.subjectId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await admin.from("examhub_audit_logs").insert({
      actor_id: session.userId,
      action: "subject_updated",
      target_type: "subject",
      target_id: d.subjectId,
      metadata: updateData,
    });
    return NextResponse.json({ success: true });
  }

  if (kind === "unit") {
    const parsed = unitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid unit" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const { data, error } = await admin
      .from("examhub_units")
      .upsert(
        {
          subject_id: d.subjectId,
          unit_number: d.unitNumber,
          title: d.title,
          topics_summary: d.topicsSummary,
          learning_objectives: d.learningObjectives,
          important_concepts: d.importantConcepts,
          important_formulas: d.importantFormulas,
          practical_topics: d.practicalTopics,
          sort_order: d.unitNumber,
        },
        { onConflict: "subject_id,unit_number" }
      )
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, data });
  }

  if (kind === "topic") {
    const parsed = topicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid topic" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const slug = `${slugify(d.title)}-${crypto.randomUUID().slice(0, 4)}`;
    const { data, error } = await admin
      .from("examhub_topics")
      .insert({
        unit_id: d.unitId,
        subject_id: d.subjectId,
        slug,
        title: d.title,
        subtopics: d.subtopics,
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true, data });
  }

  if (kind === "edit_topic") {
    const parsed = editTopicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid topic update" }, { status: 400 });
    }
    const { error } = await admin
      .from("examhub_topics")
      .update({
        title: parsed.data.title,
        subtopics: parsed.data.subtopics,
      })
      .eq("id", parsed.data.topicId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (kind === "verify_subject") {
    const parsed = verifySubjectSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    await admin
      .from("examhub_subjects")
      .update({ verification_status: parsed.data.verificationStatus })
      .eq("id", parsed.data.subjectId);

    await admin.from("examhub_audit_logs").insert({
      actor_id: session.userId,
      action: "subject_verification_updated",
      target_type: "subject",
      target_id: parsed.data.subjectId,
      metadata: { verificationStatus: parsed.data.verificationStatus },
    });
    return NextResponse.json({ success: true });
  }

  if (kind === "verify_document") {
    const parsed = verifyDocumentSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    await admin
      .from("examhub_syllabus_documents")
      .update({
        verification_status: parsed.data.verificationStatus,
        reviewed_by: session.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.documentId);

    await admin.from("examhub_audit_logs").insert({
      actor_id: session.userId,
      action: "syllabus_document_verified",
      target_type: "syllabus_document",
      target_id: parsed.data.documentId,
      metadata: { verificationStatus: parsed.data.verificationStatus },
    });
    return NextResponse.json({ success: true });
  }

  if (kind === "submit_extracted_syllabus") {
    const parsed = submitExtractedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid extracted syllabus payload" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    // Never mark extracted draft officially verified automatically
    const { error } = await admin
      .from("examhub_syllabus_documents")
      .update({
        subject_id: d.subjectId || null,
        extracted_payload: d.extractedPayload,
        extraction_status: "pending_review",
        verification_status: "pending_verification",
      })
      .eq("id", d.documentId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  }

  if (kind === "review_extracted_syllabus") {
    const parsed = reviewExtractedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid review request" }, { status: 400 });
    }
    const d = parsed.data;
    const { data: doc } = await admin
      .from("examhub_syllabus_documents")
      .select("*")
      .eq("id", d.documentId)
      .maybeSingle();

    if (!doc) {
      return NextResponse.json({ error: "Syllabus document not found" }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    const targetSubjectId = d.applyToSubjectId || doc.subject_id || null;

    if (d.decision === "approved" && targetSubjectId && doc.extracted_payload) {
      const payloadCheck = extractedSyllabusSchema.safeParse(doc.extracted_payload);
      if (payloadCheck.success) {
        for (const u of payloadCheck.data.units) {
          const { data: savedUnit } = await admin
            .from("examhub_units")
            .upsert(
              {
                subject_id: targetSubjectId,
                unit_number: u.unitNumber,
                title: u.title,
                topics_summary: u.topicsSummary,
                important_concepts: u.importantConcepts,
                important_formulas: u.importantFormulas,
                sort_order: u.unitNumber,
              },
              { onConflict: "subject_id,unit_number" }
            )
            .select("id")
            .single();

          if (savedUnit && u.topics.length > 0) {
            for (let i = 0; i < u.topics.length; i++) {
              const t = u.topics[i];
              await admin.from("examhub_topics").upsert(
                {
                  unit_id: savedUnit.id,
                  subject_id: targetSubjectId,
                  slug: `${slugify(t.title)}`,
                  title: t.title,
                  subtopics: t.subtopics,
                  sort_order: i + 1,
                },
                { onConflict: "unit_id,slug" }
              );
            }
          }
        }
      }
    }

    await admin
      .from("examhub_syllabus_documents")
      .update({
        extraction_status: d.decision,
        review_notes: d.reviewNotes || null,
        reviewed_by: session.userId,
        reviewed_at: nowIso,
      })
      .eq("id", d.documentId);

    await admin.from("examhub_audit_logs").insert({
      actor_id: session.userId,
      action:
        d.decision === "approved"
          ? "syllabus_extraction_approved"
          : "syllabus_extraction_rejected",
      target_type: "syllabus_document",
      target_id: d.documentId,
      metadata: {
        subjectId: targetSubjectId,
        reviewNotes: d.reviewNotes || null,
      },
    });

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown syllabus action" }, { status: 400 });
}
