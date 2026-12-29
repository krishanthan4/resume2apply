/* eslint-disable @typescript-eslint/no-explicit-any */
import { DateTime } from "luxon";
import dbConnect from "@/app/utils/mongodb";
import CoverLetterTemplate from "@/app/models/CoverLetterTemplate";
import { getEmailServiceForUser } from "@/app/utils/emailSending/EmailService";
import { renderResumePdf, renderResumePdfForUser } from "@/app/utils/renderResumePdf";

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

export function fillPlaceholders(text: string, values: { company?: string; position?: string }, asHtml = true): string {
  const company = asHtml ? escapeHtml(values.company || "") : String(values.company || "");
  const position = asHtml ? escapeHtml(values.position || "") : String(values.position || "");
  return String(text || "")
    .replace(/\{\{company(?:Name)?\}\}/gi, company)
    .replace(/\{\{(?:job)?(?:T|t)itle\}\}/gi, position)
    .replace(/\{\{title\}\}/gi, position)
    .replace(/\{\{position\}\}/gi, position);
}

export function computeSmartSlot(now: Date, tz: string): Date {
  const local = DateTime.fromJSDate(now, { zone: tz });
  const morning = local.set({ hour: 8, minute: 45, second: 0, millisecond: 0 });
  const late = local.set({ hour: 11, minute: 58, second: 0, millisecond: 0 });

  if (local.weekday >= 6) {
    const next = local.plus({ days: local.weekday === 6 ? 2 : 1 }).set({ hour: 8, minute: 45, second: 0, millisecond: 0 });
    return next.toJSDate();
  }
  if (local < morning) return morning.toJSDate();
  if (local < late) return late.toJSDate();

  const nextStart = local.plus({ days: 1 });
  let next = nextStart;
  while (next.weekday >= 6) {
    next = next.plus({ days: 1 });
  }
  return next.set({ hour: 8, minute: 45, second: 0, millisecond: 0 }).toJSDate();
}

export async function buildApplicationEmail(job: any, user: any): Promise<{ subject: string; html: string; attachments: any[] }> {
  let subject = `Application for ${job.appliedJobPosition}`;
  let html = `<p>Hi,</p><p>I'm applying for the <b>${escapeHtml(job.appliedJobPosition)}</b> at ${escapeHtml(job.companyName)}.</p>`;

  if (job.coverLetterId) {
    const template = await CoverLetterTemplate.findOne({ _id: job.coverLetterId, userId: job.userId }).lean();
    if (template) {
      subject = fillPlaceholders(template.subject || subject, { company: job.companyName, position: job.appliedJobPosition }, false);
      const body = fillPlaceholders(template.body || "", { company: job.companyName, position: job.appliedJobPosition });
      html = body.replace(/\n/g, "<br/>");
    }
  }
  if (job.automation?.subjectOverride) {
    subject = String(job.automation.subjectOverride).replace(/[\r\n]+/g, " ").slice(0, 150);
  }
  if (typeof job.emailSubject === "string" && job.emailSubject.trim()) {
    subject = job.emailSubject.replace(/[\r\n]+/g, " ").trim().slice(0, 150);
  }

  const attachments: any[] = [];
  const userName = user?.name || "Candidate";
  if (job.cvAttachment?.dataUrl) {
    let base64Pdf = job.cvAttachment.dataUrl;
    if (base64Pdf.includes(",")) base64Pdf = base64Pdf.split(",")[1];
    const customName = job.resumeFileName || job.cvAttachment.fileName;
    let finalFileName = customName?.trim();
    if (finalFileName) {
      finalFileName = finalFileName.replace(/\s+/g, "_");
      if (!/\.[a-zA-Z0-9]+$/.test(finalFileName)) {
        finalFileName += job.cvAttachment.fileName?.match(/\.[a-zA-Z0-9]+$/)?.[0] || ".pdf";
      }
    } else {
      finalFileName = job.cvAttachment.fileName || `${String(userName).replace(/\s+/g, "_")}__${String(job.companyName).replace(/\s+/g, "_")}__resume.pdf`;
    }
    attachments.push({ filename: finalFileName, content: base64Pdf, contentType: job.cvAttachment.mimeType || "application/pdf" });
  } else {
    try {
      let pdf: Buffer;
      if (job.resumeData?.customData) {
        pdf = await renderResumePdf(job.resumeData.customData, job.resumeData.customData.type || "detailed", true);
      } else {
        pdf = await renderResumePdfForUser(String(job.userId), { type: "detailed", execSummaryId: job.execSummaryId });
      }
      let finalFileName = job.resumeFileName?.trim();
      if (finalFileName) {
        finalFileName = finalFileName.replace(/\s+/g, "_");
        if (!finalFileName.toLowerCase().endsWith(".pdf")) finalFileName += ".pdf";
      } else {
        finalFileName = `${String(userName).replace(/\s+/g, "_")}__${String(job.companyName).replace(/\s+/g, "_")}__resume.pdf`;
      }
      attachments.push({ filename: finalFileName, content: pdf.toString("base64") });
      if (!attachments.length) throw new Error("CV attachment was not created");
    } catch (error) {
      console.error("PDF attachment preparation failed:", error);
      throw new ApplicationEmailError("Could not generate the CV attachment. Email was not sent.", "attachment_failed");
    }
  }

  return { subject, html, attachments };
}

export class ApplicationEmailError extends Error {
  constructor(message: string, public code = "email_error") { super(message); }
}

export async function scheduleApplicationEmail({
  job,
  userId,
  mode,
  customTime,
}: {
  job: any;
  userId: string;
  mode: "smart" | "now" | "custom";
  customTime?: string | Date;
}) {
  await dbConnect();
  const User = (await import("@/app/models/User")).default;
  const user = await User.findById(userId);
  if (!user) throw new ApplicationEmailError("User not found", "user_not_found");

  let scheduledTime: Date;
  if (mode === "now") {
    scheduledTime = new Date();
  } else if (mode === "custom") {
    scheduledTime = customTime instanceof Date ? customTime : new Date(customTime || "");
    if (isNaN(scheduledTime.getTime())) throw new ApplicationEmailError("Invalid custom schedule time", "invalid_time");
    if (scheduledTime <= new Date()) throw new ApplicationEmailError("Custom schedule time must be in the future", "invalid_time");
  } else {
    scheduledTime = computeSmartSlot(new Date(), process.env.APPLY_TIMEZONE || "Asia/Colombo");
  }

  const email = await buildApplicationEmail(job, user);
  const emailService = await getEmailServiceForUser(userId);
  const provider = user.emailConnection?.provider;
  const isOAuth = provider === "gmail" || provider === "outlook";

  if (mode !== "now" && isOAuth) {
    job.scheduledEmailDate = scheduledTime;
    job.scheduleStatus = "pending";
    await job.save();
    return { scheduledTime, job };
  }

  const scheduledAt = mode === "now" ? undefined : scheduledTime.toISOString();
  const response = await emailService.sendEmail(job.companyEmail, email.subject, email.html, email.attachments, scheduledAt);
  if (!response.success || response.error) {
    throw new ApplicationEmailError(response.error?.message || "Failed to send email", "send_failed");
  }

  if (mode !== "now" && response.data?.id) job.resendEmailId = response.data.id;
  job.scheduledEmailDate = mode === "now" ? new Date() : scheduledTime;
  if (job.status === "willing_to_apply") job.status = "applied";
  await job.save();
  return { scheduledTime: job.scheduledEmailDate, job };
}
