/* eslint-disable @typescript-eslint/no-explicit-any */
export const MATCH_THRESHOLD = 0.4;

export function scoreTemplate(roleKeywords: string[], text: string): number {
  const haystack = text.toLowerCase();
  const keywords = Array.from(new Set(roleKeywords.map((keyword) => String(keyword).toLowerCase().trim()).filter(Boolean)));
  if (keywords.length === 0) return 0;
  return keywords.filter((keyword) => haystack.includes(keyword)).length / keywords.length;
}
import type { JobExtraction } from "./schema";

export function validateSelection(
  extracted: JobExtraction,
  profile: any,
  sourceText: string
): JobExtraction & { emailSource: "text" | "image" } {
  const templateIds = (profile.resumeTemplates || []).map((item: any) => String(item.id));
  const template = (profile.resumeTemplates || []).find((item: any) => String(item.id) === String(extracted.selection.resumeTemplateId));
  const roleKeywords = (extracted.roleKeywords || []).map((keyword) => String(keyword));
  const templateScore = template ? scoreTemplate(roleKeywords, `${template.name} ${template.description} ${(template.keywords || []).join(" ")}`) : 0;
  const validTemplateId = templateIds.includes(extracted.selection.resumeTemplateId) ? extracted.selection.resumeTemplateId : "";
  const resumeTemplateMatch = validTemplateId && extracted.selection.resumeTemplateMatch === "strong" && templateScore >= MATCH_THRESHOLD
    ? "strong" : validTemplateId ? "weak" : "none";

  const execIds = (profile.execSummaryTemplates || []).map((item: any) => String(item.id));
  const coverIds = (profile.coverLetterTemplates || []).map((item: any) => String(item.id));
  const projectIds = (profile.projects || []).map((item: any) => String(item.id));
  const categories = (profile.skillCategories || []).map((item: any) => String(item.category));

  const generalExec = profile.execSummaryTemplates?.find((item: any) => /general/i.test(item.title));
  const execId = execIds.includes(extracted.selection.execSummaryId)
    ? extracted.selection.execSummaryId
    : (generalExec ? String(generalExec.id) : execIds[0] || "");
  const coverId = coverIds.includes(extracted.selection.coverLetterId)
    ? extracted.selection.coverLetterId
    : (coverIds[0] || "");

  const seen = new Set<string>();
  let validProjects = (extracted.selection.projectIds || [])
    .map((id) => String(id))
    .filter((id) => projectIds.includes(id) && !seen.has(id) && seen.add(id));
  validProjects = validProjects.slice(0, 5);
  if (validProjects.length < 5) {
    for (const id of projectIds) {
      if (!seen.has(id)) validProjects.push(id);
      if (validProjects.length >= 5) break;
    }
  }

  const seenCategories = new Set<string>();
  const validCategories = (extracted.selection.skillCategoryOrder || [])
    .filter((name) => {
      const match = categories.find((category: string) => category.toLowerCase() === String(name).toLowerCase());
      if (!match || seenCategories.has(match)) return false;
      seenCategories.add(match);
      return true;
    })
    .map((name) => categories.find((category: string) => category.toLowerCase() === String(name).toLowerCase()) || String(name));

  let headline = extracted.selection.headline ? String(extracted.selection.headline).slice(0, 60) : null;
  if (headline && /\b(senior|lead|principal|manager|director|head)\b/i.test(headline)) headline = null;

  let email = extracted.applyEmail ? String(extracted.applyEmail).trim().toLowerCase().replace(/\s/g, "") : null;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) email = null;

  const alternatives = (extracted.applyEmailAlternatives || [])
    .map((value) => String(value).trim().toLowerCase())
    .filter((value, index, all) => emailRegex.test(value) && all.indexOf(value) === index);

  const subjectInstruction = extracted.subjectInstruction
    ? String(extracted.subjectInstruction).replace(/[\r\n]+/g, " ").slice(0, 150)
    : null;

  return {
    ...extracted,
    applyEmail: email,
    applyEmailAlternatives: alternatives,
    subjectInstruction,
    selection: {
      ...extracted.selection,
      resumeTemplateId: resumeTemplateMatch === "none" ? "" : validTemplateId,
      resumeTemplateMatch,
      execSummaryMatch: extracted.selection.execSummaryMatch === "strong" && execIds.includes(extracted.selection.execSummaryId) ? "strong" : extracted.selection.execSummaryMatch === "weak" ? "weak" : "none",
      coverLetterMatch: extracted.selection.coverLetterMatch === "strong" && coverIds.includes(extracted.selection.coverLetterId) ? "strong" : extracted.selection.coverLetterMatch === "weak" ? "weak" : "none",
      execSummaryId: execId,
      coverLetterId: coverId,
      projectIds: validProjects,
      skillCategoryOrder: validCategories,
      headline,
      matchNotes: String(extracted.selection.matchNotes || "").slice(0, 300),
      missingRequirements: extracted.selection.missingRequirements || [],
    },
    emailSource: email && sourceText && sourceText.includes(email) ? "text" : "image",
  };
}
