/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import crypto from "node:crypto";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import ResumeContent from "@/app/models/ResumeContent";
import ExecutiveSummaryTemplate from "@/app/models/ExecutiveSummaryTemplate";
import CoverLetterTemplate from "@/app/models/CoverLetterTemplate";
import ResumeTemplate from "@/app/models/ResumeTemplate";
import { requireAutomation } from "@/app/lib/automationAuth";
import { GeminiProvider, AiUnavailableError } from "@/app/utils/ai/gemini";
import type { AiProvider } from "@/app/utils/ai/provider";
import { buildProfileDigest } from "@/app/utils/ai/profileDigest";
import { validateSelection } from "@/app/utils/ai/selectionValidator";
import { buildResumePayload } from "@/app/utils/buildResumePayload";
import { dedupeKey } from "@/app/utils/automation/dedupe";
import { buildTelegramForJob } from "@/app/utils/automation/telegram";
import { ensureMatchingAssets } from "@/app/utils/ai/ensureTemplates";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const auth = await requireAutomation(request);
  if (!auth.ok) return NextResponse.json({ status: auth.statusName }, { status: auth.status });
  await dbConnect();

  const form = await request.formData();
  const text = String(form.get("text") || "").trim();
  const source = String(form.get("source") || "telegram");
  const file = form.get("image") as File | null;
  if (!text && !file) return NextResponse.json({ status: "bad_request" }, { status: 400 });
  if (!file && /^https?:\/\/\S+$/i.test(text)) return NextResponse.json({ status: "unsupported_link" });

  let bytes: Buffer | undefined;
  let mimeType: string | undefined;
  if (file) {
    mimeType = file.type;
    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(mimeType)) return NextResponse.json({ status: "bad_request" }, { status: 400 });
    if (file.size > 8 * 1024 * 1024) return NextResponse.json({ status: "bad_request" }, { status: 400 });
    bytes = Buffer.from(await file.arrayBuffer());
  }

  const hashInput = bytes ? bytes : text.normalize("NFKC").replace(/\s+/g, " ").trim();
  const inputHash = crypto.createHash("sha256").update(hashInput).digest("hex");
  const existing = await Job.findOne({ userId: auth.identity.userId, "automation.inputHash": inputHash }).sort({ createdAt: -1 });
  if (existing) return NextResponse.json({ status: "duplicate", jobId: String(existing._id), approvalStatus: existing.approvalStatus || null });

  const resumeContent = await ResumeContent.findOne({ userId: auth.identity.userId }).lean();
  if (!resumeContent) return NextResponse.json({ status: "no_resume_content" }, { status: 409 });
  const execTemplates = await ExecutiveSummaryTemplate.find({ userId: auth.identity.userId }).lean();
  const coverTemplates = await CoverLetterTemplate.find({ userId: auth.identity.userId }).lean();
  const resumeTemplates = await ResumeTemplate.find({ userId: auth.identity.userId }).lean();
  const profile = buildProfileDigest(resumeContent, execTemplates, coverTemplates, resumeTemplates);
  const provider: AiProvider = new GeminiProvider();

  let extracted;
  try {
    extracted = await provider.extractAndSelect({ text, mimeType, bytes, profileDigest: profile });
  } catch (error) {
    if (error instanceof AiUnavailableError) return NextResponse.json({ status: "ai_unavailable" }, { status: 503 });
    throw error;
  }

  if (!extracted.isJobPost) return NextResponse.json({ status: "not_a_job" });
  if (extracted.confidence < 0.5 || !extracted.company || !extracted.position) return NextResponse.json({ status: "needs_info", extracted });

  const validated = validateSelection(extracted, profile, text);
  let ensured;
  try {
    ensured = await ensureMatchingAssets({
      userId: auth.identity.userId,
      extracted: validated,
      selection: validated.selection,
      profile,
      resumeContent,
      provider,
    });
  } catch (error) {
    console.error("ensureMatchingAssets failed:", error);
    ensured = null;
  }
  const execTemplate = ensured?.execSummary || execTemplates.find((template: any) => String(template._id) === validated.selection.execSummaryId);
  const coverTemplate = ensured?.coverLetter || coverTemplates.find((template: any) => String(template._id) === validated.selection.coverLetterId);
  const resumeTemplate = ensured?.resumeTemplate || resumeTemplates.find((template: any) => String(template._id) === validated.selection.resumeTemplateId) || resumeTemplates.find((template: any) => template.isDefault) || resumeTemplates[0];
  const execText = execTemplate?.detailedSummary || execTemplate?.shortSummary || execTemplate?.content || "";
  const payload = buildResumePayload({
    resumeContent,
    execSummaryText: execText,
    targetCompany: validated.company,
    targetPosition: validated.position,
    projectOrder: validated.selection.projectIds,
    skillCategoryOrder: validated.selection.skillCategoryOrder,
    headline: validated.selection.headline,
    maxProjects: validated.selection.projectIds.length,
    templateConfig: resumeTemplate?.config,
  });

  const key = dedupeKey(validated.company, validated.position, validated.applyEmail);
  let deadline: Date | undefined;
  if (validated.deadline) {
    const parsed = new Date(validated.deadline);
    if (!isNaN(parsed.getTime())) deadline = parsed;
  }

  const projectNames = validated.selection.projectIds
    .map((id: string) => resumeContent.projects?.find((project: any) => String(project._id) === id)?.title)
    .filter(Boolean);
  const automation = {
    source,
    confidence: validated.confidence,
    matchScore: validated.selection.matchScore,
    matchNotes: validated.selection.matchNotes,
    missingRequirements: validated.selection.missingRequirements,
    location: validated.location,
    deadline,
    applyUrl: validated.applyUrl,
    alternativeEmails: validated.applyEmailAlternatives,
    emailSource: validated.emailSource,
    subjectOverride: validated.subjectInstruction,
    dedupeKey: key,
    inputHash,
    execSummaryName: execTemplate?.title,
    coverLetterName: coverTemplate?.name,
    projectNames,
    resumeTemplateId: resumeTemplate?._id ? String(resumeTemplate._id) : undefined,
    resumeTemplateName: resumeTemplate?.name,
    generated: ensured?.generated || { resumeTemplate: false, execSummary: false, coverLetter: false },
    warnings: ensured?.warnings || [],
  };

  try {
    const job = await Job.create({
      userId: auth.identity.userId,
      status: "willing_to_apply",
      approvalStatus: "pending",
      companyName: validated.company,
      appliedJobPosition: validated.position,
      companyEmail: validated.applyEmail,
      jobDescription: validated.jobDescription,
      companyDetails: validated.companyDetails,
      jobPostedDate: new Date(),
      execSummaryId: execTemplate?._id ? String(execTemplate._id) : String(validated.selection.execSummaryId),
      coverLetterId: coverTemplate?._id,
      resumeData: { templateName: "detailed", customData: payload },
      automation,
    });
    return NextResponse.json({ status: "created", jobId: String(job._id), telegram: buildTelegramForJob(job) }, { status: 201 });
  } catch (error: unknown) {
    if ((error as { code?: number })?.code === 11000) {
      const existingJob = await Job.findOne({ userId: auth.identity.userId, "automation.dedupeKey": key }).sort({ createdAt: -1 });
      return NextResponse.json({ status: "duplicate", jobId: existingJob ? String(existingJob._id) : null, approvalStatus: existingJob?.approvalStatus || null });
    }
    throw error;
  }
}
