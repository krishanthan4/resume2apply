/* eslint-disable @typescript-eslint/no-explicit-any */
import { computeSmartSlot } from "@/app/utils/applicationEmail";

export function escapeTelegram(value: unknown): string {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function buildTelegramForJob(job: any) {
  const id = String(job._id);
  const position = escapeTelegram(job.appliedJobPosition || "Unknown position");
  const company = escapeTelegram(job.companyName || "Unknown company");
  const location = escapeTelegram(job.automation?.location || "");
  const deadline = job.automation?.deadline ? new Date(job.automation.deadline).toISOString().slice(0, 10) : "";
  const email = escapeTelegram(job.companyEmail || "");
  const alternatives = (job.automation?.alternativeEmails || []).map((value: string) => escapeTelegram(value));
  const execName = job.automation?.execSummaryName || "selected executive summary";
  const coverName = job.automation?.coverLetterName || "selected cover letter";
  const projects = job.automation?.projectNames || [];
  const score = job.automation?.matchScore ?? "";
  const notes = escapeTelegram(job.automation?.matchNotes || "");
  const gaps = (job.automation?.missingRequirements || []).map((value: string) => escapeTelegram(value));
  const subject = escapeTelegram(job.automation?.subjectOverride || "default template subject");
  const planned = computeSmartSlot(new Date(), process.env.APPLY_TIMEZONE || "Asia/Colombo");

  const lines = [`<b>${position} — ${company}</b>`];
  if (location) lines.push(`Location: ${location}`);
  if (deadline) lines.push(`Deadline: ${escapeTelegram(deadline)}`);
  if (email) lines.push(`Apply email: <code>${email}</code>`);
  if (job.automation?.emailSource === "image") lines.push("⚠️ Email read from image — double-check");
  if (alternatives.length) lines.push(`Alternatives: ${alternatives.map((value: string) => `<code>${value}</code>`).join(", ")}`);
  if (score !== "") lines.push(`Match score: ${score}/100`);
  if (notes) lines.push(`Notes: ${notes}`);
  if (gaps.length) lines.push(`Gaps: ${gaps.join("; ")}`);
  lines.push(`Summary: ${escapeTelegram(execName)}; Cover letter: ${escapeTelegram(coverName)}`);
  if (job.automation?.resumeTemplateName) lines.push(`Template: ${escapeTelegram(job.automation.resumeTemplateName)}${job.automation.generated?.resumeTemplate ? " (AI-generated)" : ""}`);
  if (job.automation.generated?.execSummary) lines.push("AI-generated summary (review before use)");
  if (job.automation.generated?.coverLetter) lines.push("AI-generated cover letter (review before use)");
  for (const warning of job.automation?.warnings || []) lines.push(`Warning: ${escapeTelegram(warning)}`);
  if (projects.length) lines.push(`Projects: ${projects.map((value: string) => escapeTelegram(value)).join(", ")}`);
  lines.push(`Email subject: ${subject}`);
  lines.push(`Planned send time: ${planned.toISOString()}`);
  if (!email) lines.push("No email found. Reply to this message with the address.");
  lines.push(`ID: <code>${escapeTelegram(id)}</code>`);

  const keyboard: Array<{ text: string; callback_data?: string; url?: string }> = [];
  if (email) {
    keyboard.push({ text: "✅ Schedule", callback_data: `d:a:${id}` }, { text: "⚡ Send now", callback_data: `d:n:${id}` }, { text: "❌ Skip", callback_data: `d:r:${id}` });
  } else {
    keyboard.push({ text: "❌ Skip", callback_data: `d:r:${id}` });
  }
  const baseUrl = process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_BASE_URL || "";
  if (/^https:\/\//i.test(baseUrl)) {
    keyboard.push({ text: "✏️ Edit CV", url: `${baseUrl}/dashboard/resume-design?jobId=${encodeURIComponent(id)}` });
  }
  keyboard.push({ text: "🔗 Open card", url: `${process.env.NEXT_PUBLIC_BASE_URL || ""}/dashboard/job-apply?openJob=${encodeURIComponent(id)}` });
  if (!email && job.automation?.applyUrl) keyboard.push({ text: "🔗 Apply link", url: job.automation.applyUrl });

  return { text: lines.join("\n"), parseMode: "HTML", buttons: keyboard };
}
