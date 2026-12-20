/* eslint-disable @typescript-eslint/no-explicit-any */
import type { JobExtraction } from "./schema";

export function validateSelection(
  extracted: JobExtraction,
  profile: any,
  sourceText: string
): JobExtraction & { emailSource: "text" | "image" } {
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
  validProjects = validProjects.slice(0, 4);
  if (validProjects.length < 2) {
    validProjects = projectIds.slice(0, 2);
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
