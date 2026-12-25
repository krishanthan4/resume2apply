/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { defaultResumeConfig } from "@/app/utils/resumeDefaults";
import { withoutTrailingSpace } from "@/app/components/resume-template/getEditorLines";
import { sanitizeTemplateConfig, type TemplateConfig } from "@/app/utils/resumeTemplateConfig";

function plainObject(value: any) {
  if (!value) return {};
  const plain = typeof value.toObject === "function" ? value.toObject() : { ...value };
  const { userId: _userId, __v: _v, ...rest } = plain;
  return rest;
}

export function buildResumePayload({
  resumeContent,
  execSummaryText,
  targetCompany,
  targetPosition,
  projectOrder,
  skillCategoryOrder,
  headline,
  maxProjects,
  templateConfig,
}: {
  resumeContent: any;
  execSummaryText?: string;
  targetCompany?: string | null;
  targetPosition?: string | null;
  projectOrder?: string[];
  skillCategoryOrder?: string[];
  headline?: string | null;
  maxProjects?: number;
  templateConfig?: TemplateConfig;
}) {
  const base = plainObject(resumeContent);
  const templateStyle = sanitizeTemplateConfig(templateConfig);
  const merged = { ...base, ...defaultResumeConfig, ...templateStyle };

  const projects = Array.isArray(base.projects) ? base.projects : [];
  const effectiveProjectOrder = projectOrder || templateStyle.projectOrder || [];
  const projectIds = new Set(effectiveProjectOrder);
  const chosen = effectiveProjectOrder
    .map((id) => projects.find((project: any) => String(project._id) === String(id)))
    .filter(Boolean);
  const rest = projects.filter((project: any) => !projectIds.has(String(project._id)));
  merged.projects = [...chosen, ...rest];

  const skills = Array.isArray(base.skillsData) ? base.skillsData : [];
  const categoryOrder = skillCategoryOrder || templateStyle.skillCategoryOrder || [];
  const lowerOrder = categoryOrder.map((name) => name.toLowerCase());
  const orderedSkills = lowerOrder
    .map((name) => skills.find((skill: any) => String(skill.category).toLowerCase() === name))
    .filter(Boolean);
  const chosenCategories = new Set(orderedSkills.map((skill: any) => String(skill.category).toLowerCase()));
  merged.skillsData = [...orderedSkills, ...skills.filter((skill: any) => !chosenCategories.has(String(skill.category).toLowerCase()))];

  merged.selectedExecutiveSummaryText = execSummaryText || "";
  merged.targetCompany = targetCompany || "";
  merged.targetPosition = targetPosition || "";
  merged.jobTitle = headline || merged.jobTitle || "";
  const clampCount = maxProjects ?? chosen.length;
  merged.maxProjects = Math.max(4, Math.min(5, clampCount));
  merged.lineSpaces = withoutTrailingSpace(merged);

  return merged;
}
