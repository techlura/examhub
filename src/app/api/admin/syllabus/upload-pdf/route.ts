import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSessionContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10MB

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionContext();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const formData = await request.formData();
  const title = String(formData.get("title") || "").trim();
  const regulationId = String(formData.get("regulationId") || "").trim();
  const branchId = String(formData.get("branchId") || "").trim();
  const semesterRaw = String(formData.get("semesterNumber") || "").trim();
  const subjectIdRaw = String(formData.get("subjectId") || "").trim();
  const academicYear = String(formData.get("academicYear") || "").trim();
  const sourceUrl = String(formData.get("sourceUrl") || "").trim();
  const extractedRaw = String(formData.get("extractedPayload") || "").trim();
  const requestedStatus = String(formData.get("verificationStatus") || "pending_verification");
  const file = formData.get("file");

  if (!title || !regulationId || !branchId) {
    return NextResponse.json(
      { error: "Title, Regulation, and Branch are required." },
      { status: 400 }
    );
  }

  let parsedExtracted: unknown = null;
  if (extractedRaw) {
    try {
      parsedExtracted = JSON.parse(extractedRaw);
    } catch {
      return NextResponse.json(
        { error: "Extracted syllabus draft must be valid JSON." },
        { status: 400 }
      );
    }
  }

  // Never automatically mark AI/draft extracted content as verified
  const verificationStatus =
    !parsedExtracted && requestedStatus === "verified" ? "verified" : "pending_verification";

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service role unavailable" }, { status: 503 });
  }

  let storagePath: string | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are permitted." }, { status: 400 });
    }
    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json({ error: "PDF size must be <= 10 MB." }, { status: 400 });
    }

    storagePath = `${regulationId}/${branchId}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}.pdf`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await admin.storage
      .from("examhub-syllabus-pdfs")
      .upload(storagePath, buffer, { contentType: "application/pdf", upsert: false });

    if (uploadErr) {
      return NextResponse.json({ error: "Failed to upload syllabus PDF" }, { status: 500 });
    }
  }

  const insertPayload: Record<string, unknown> = {
    regulation_id: regulationId,
    branch_id: branchId,
    semester_number: semesterRaw ? Number(semesterRaw) : null,
    subject_id: subjectIdRaw || null,
    title,
    source_url: sourceUrl || null,
    storage_path: storagePath,
    verification_status: verificationStatus,
    uploaded_by: session.userId,
  };
  if (academicYear) insertPayload.academic_year = academicYear;
  if (parsedExtracted) {
    insertPayload.extracted_payload = parsedExtracted;
    insertPayload.extraction_status = "pending_review";
  }

  const { data, error } = await admin
    .from("examhub_syllabus_documents")
    .insert(insertPayload)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: `Could not save syllabus document: ${error.message}` },
      { status: 500 }
    );
  }

  await admin.from("examhub_audit_logs").insert({
    actor_id: session.userId,
    action: "syllabus_pdf_uploaded",
    target_type: "syllabus_document",
    target_id: data.id,
    metadata: {
      title,
      verificationStatus,
      hasExtractedDraft: Boolean(parsedExtracted),
    },
  });

  return NextResponse.json({ success: true, data });
}
