/* eslint-disable @typescript-eslint/no-explicit-any */
import type { AiProvider, GeneratedBundle } from "./provider";
import type { JobExtraction } from "./schema";
import { validateGeneratedSummary, validateGeneratedCoverLetter, type ProfileFacts } from "./generatedValidator";
import { sanitizeTemplateConfig } from "@/app/utils/resumeTemplateConfig";
import ResumeTemplate from "@/app/models/ResumeTemplate";
import ExecutiveSummaryTemplate from "@/app/models/ExecutiveSummaryTemplate";
import CoverLetterTemplate from "@/app/models/CoverLetterTemplate";

export const DAILY_AI_GENERATION_CAP = 20;
export const roleKeyFor = (roleFamily: string) => roleFamily.toLowerCase().trim().replace(/\s+/g, " ");

export type EnsureAssetsResult = {
  resumeTemplate: any;
  execSummary: any;
  coverLetter: any;
  generated: { resumeTemplate: boolean; execSummary: boolean; coverLetter: boolean };
  warnings: string[];
};

export async function ensureMatchingAssets(input: {
  userId: string;
  extracted: JobExtraction;
  selection: JobExtraction["selection"] & Record<string, unknown>;
  profile: any;
  resumeContent: any;
  provider: AiProvider;
  opts?: { generationEnabled?: boolean; dailyCap?: number };
}): Promise<EnsureAssetsResult> {
  const selection = input.selection as any;
  void input.profile;
  const roleFamily = String(input.extracted.roleFamily || input.extracted.position || "General role").slice(0, 60);
  const roleKey = roleKeyFor(roleFamily);
  const warnings: string[] = [];

  const existingTemplates = await ResumeTemplate.find({ userId: input.userId });
  const existingExec = await ExecutiveSummaryTemplate.find({ userId: input.userId });
  const existingCover = await CoverLetterTemplate.find({ userId: input.userId });

  let resumeTemplate = existingTemplates.find((item: any) => String(item._id) === String(selection.resumeTemplateId));
  let execSummary = existingExec.find((item: any) => String(item._id) === String(selection.execSummaryId));
  let coverLetter = existingCover.find((item: any) => String(item._id) === String(selection.coverLetterId));

  const matchedTemplate = selection.resumeTemplateMatch === "strong";
  const matchedExec = selection.execSummaryMatch === "strong";
  const matchedCover = selection.coverLetterMatch === "strong";
  const generated = { resumeTemplate: false, execSummary: false, coverLetter: false };

  const profileFacts: ProfileFacts = {
    currentJobTitle: String(input.resumeContent?.personalDetails?.jobTitle || ""),
    skillCategories: (input.resumeContent?.skillsData || []).map((item: any) => ({ category: String(item.category || ""), skills: Array.isArray(item.skills) ? item.skills.map(String) : [] })),
    projects: (input.resumeContent?.projects || []).map((item: any) => ({
      title: String(item.title || ""),
      techStack: String(item.techStack || ""),
      highlights: Array.isArray(item.description) ? item.description.slice(0, 2).map((bullet: unknown) => String(bullet).slice(0, 200)) : [],
    })),
    experience: (input.resumeContent?.experience || []).map((item: any) => ({
      title: String(item.title || ""),
      ...(item.company ? { company: String(item.company) } : {}),
      achievements: Array.isArray(item.description) ? item.description.slice(0, 3).map((bullet: unknown) => String(bullet).slice(0, 200)) : [],
    })),
  };

  let bundle: GeneratedBundle = {};
  if ((input.opts?.generationEnabled !== false) && (!matchedTemplate || !matchedExec || !matchedCover)) {
    const dailyCap = input.opts?.dailyCap ?? DAILY_AI_GENERATION_CAP;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [execCount, coverCount, templateCount] = await Promise.all([
      ExecutiveSummaryTemplate.countDocuments({ userId: input.userId, source: "ai", createdAt: { $gte: since } }),
      CoverLetterTemplate.countDocuments({ userId: input.userId, source: "ai", createdAt: { $gte: since } }),
      ResumeTemplate.countDocuments({ userId: input.userId, source: "ai", createdAt: { $gte: since } }),
    ]);
    if (execCount + coverCount + templateCount >= dailyCap) {
      warnings.push("AI generation daily cap reached; used existing fallbacks.");
    } else if (input.provider.generateTemplates) {
      try {
        bundle = await input.provider.generateTemplates({
          roleFamily,
          roleKeywords: input.extracted.roleKeywords || [],
          jobContext: String(input.extracted.jobDescription || "").slice(0, 1500),
          profileFacts,
          needsExecSummary: !matchedExec,
          needsCoverLetter: !matchedCover,
          needsResumeTemplate: !matchedTemplate,
        });
      } catch {
        warnings.push("AI generation unavailable; used existing fallbacks.");
      }

      const summaryValidation = bundle.execSummary ? validateGeneratedSummary(bundle.execSummary, profileFacts) : null;
      const coverValidation = bundle.coverLetter ? validateGeneratedCoverLetter(bundle.coverLetter) : null;
      const retryInstructions = {
        execSummary: summaryValidation && !summaryValidation.ok ? summaryValidation.reason : undefined,
        coverLetter: coverValidation && !coverValidation.ok ? coverValidation.reason : undefined,
      };
      if (input.provider.generateTemplates && (retryInstructions.execSummary || retryInstructions.coverLetter)) {
        try {
          const retryBundle = await input.provider.generateTemplates({
            roleFamily,
            roleKeywords: input.extracted.roleKeywords || [],
            jobContext: String(input.extracted.jobDescription || "").slice(0, 1500),
            profileFacts,
            needsExecSummary: Boolean(retryInstructions.execSummary),
            needsCoverLetter: Boolean(retryInstructions.coverLetter),
            needsResumeTemplate: false,
            retryInstructions,
          });
          if (retryBundle.execSummary) bundle.execSummary = retryBundle.execSummary;
          if (retryBundle.coverLetter) bundle.coverLetter = retryBundle.coverLetter;
        } catch {
          // Keep the first draft so its validation warning can be reported below.
        }
      }
    }
  }

  if (!matchedExec) {
    const existing = await ExecutiveSummaryTemplate.findOne({ userId: input.userId, source: "ai", roleKey });
    if (existing) execSummary = existing;
    else if (bundle.execSummary) {
      const validated = validateGeneratedSummary(bundle.execSummary, profileFacts);
      if (validated.ok) {
        try {
          execSummary = await ExecutiveSummaryTemplate.findOneAndUpdate(
            { userId: input.userId, roleKey, source: "ai" },
            { $set: { userId: input.userId, source: "ai", roleKey, title: validated.value.title, shortSummary: validated.value.shortSummary, detailedSummary: validated.value.detailedSummary } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
          generated.execSummary = true;
        } catch (error: any) {
          if (String(error?.code) === "11000") execSummary = await ExecutiveSummaryTemplate.findOne({ userId: input.userId, roleKey, source: "ai" });
          else warnings.push("Could not save generated executive summary.");
        }
      } else warnings.push(`Generated executive summary rejected: ${validated.reason}`);
    }
  }

  if (!matchedCover) {
    const existing = await CoverLetterTemplate.findOne({ userId: input.userId, source: "ai", roleKey });
    if (existing) coverLetter = existing;
    else if (bundle.coverLetter) {
      const validated = validateGeneratedCoverLetter(bundle.coverLetter);
      if (validated.ok) {
        try {
          coverLetter = await CoverLetterTemplate.findOneAndUpdate(
            { userId: input.userId, roleKey, source: "ai" },
            { $set: { userId: input.userId, source: "ai", roleKey, name: validated.value.name, subject: validated.value.subject, body: validated.value.body } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
          generated.coverLetter = true;
        } catch (error: any) {
          if (String(error?.code) === "11000") coverLetter = await CoverLetterTemplate.findOne({ userId: input.userId, roleKey, source: "ai" });
          else warnings.push("Could not save generated cover letter.");
        }
      } else warnings.push(`Generated cover letter rejected: ${validated.reason}`);
    }
  }

  if (!matchedTemplate) {
    const duplicateName = roleFamily.trim();
    const nameKey = duplicateName.toLowerCase().replace(/\s+/g, " ");
    let created = await ResumeTemplate.findOne({ userId: input.userId, source: "ai", roleKey });
    if (!created) created = await ResumeTemplate.findOne({ userId: input.userId, nameKey });
    if (!created) {
      const base = existingTemplates.sort((a: any, b: any) => Number(b.isDefault) - Number(a.isDefault))[0];
      const baseConfig = sanitizeTemplateConfig(base?.config || {});
      const templateName = roleFamily.replace(/\b\w/g, (letter) => letter.toUpperCase());
      try {
        created = await ResumeTemplate.create({
          userId: input.userId,
          name: templateName.slice(0, 80),
          nameKey,
          description: `AI-selected template for ${roleFamily}`.slice(0, 300),
          keywords: (input.extracted.roleKeywords || []).slice(0, 20),
          isDefault: false,
          source: "ai",
          roleKey,
          config: { ...baseConfig, projectOrder: selection.projectIds || baseConfig.projectOrder || [], skillCategoryOrder: selection.skillCategoryOrder || baseConfig.skillCategoryOrder || [], jobTitle: selection.headline || baseConfig.jobTitle || "", maxProjects: 5 },
          execSummaryId: execSummary?._id || null,
          coverLetterId: coverLetter?._id || null,
        });
        generated.resumeTemplate = true;
      } catch (error: any) {
        if (String(error?.code) === "11000") created = await ResumeTemplate.findOne({ userId: input.userId, $or: [{ roleKey, source: "ai" }, { nameKey }] });
        else warnings.push("Could not save generated resume template.");
      }
    }
    resumeTemplate = created || resumeTemplate;
  }

  if (!execSummary) execSummary = existingExec.find((item: any) => /general/i.test(item.title)) || existingExec[0] || null;
  if (!coverLetter) coverLetter = existingCover[0] || null;
  if (!resumeTemplate) resumeTemplate = existingTemplates.find((item: any) => item.isDefault) || existingTemplates[0] || null;

  return { resumeTemplate, execSummary, coverLetter, generated, warnings };
}
