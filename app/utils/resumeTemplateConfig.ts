import { defaultResumeConfig } from "@/app/utils/resumeDefaults";

export type TemplateConfig = Record<string, unknown> & {
  projectOrder?: string[];
  hiddenProjectIds?: string[];
  skillCategoryOrder?: string[];
  jobTitle?: string;
  maxProjects?: number;
};

export const TEMPLATE_STYLE_KEYS = [
  "fontSizeBase","fontSizeTitle","lineHeightBase","textBulletSpace","subTitlesSpaceBottom",
  "headerNameMarginBottom","sectionTitleBoxMarginTop","sectionTitleBoxMarginBottom","sectionTitleBoxPaddingTop",
  "experienceBulletSpace","experienceTitlesSpaceBottom","pagePaddingTop","pagePaddingBottom","pagePaddingLeft",
  "pagePaddingRight","dividerPosition","borderColor","enableIcons","underlineLinks","sectionTitlesUppercase",
  "titleColor","maxExperienceBullets","maxProjectBullets","showGraduationDate","noHyperlinks","showLocation",
  "showPhoneNumber","showWebsite","showGithub","showLinkedin","showExecutiveSummary","showJobTitle",
  "showProjectTechStack","showProjectGithub","showProjectLive","sidebarWidth","type","sectionsOrder",
  "execTemplateId","maxProjects"
] as const;

const NUMBER_KEYS = new Set([
  "fontSizeBase","fontSizeTitle","lineHeightBase","textBulletSpace","subTitlesSpaceBottom","headerNameMarginBottom",
  "sectionTitleBoxMarginTop","sectionTitleBoxMarginBottom","sectionTitleBoxPaddingTop","experienceBulletSpace",
  "experienceTitlesSpaceBottom","pagePaddingTop","pagePaddingBottom","pagePaddingLeft","pagePaddingRight",
  "maxExperienceBullets","maxProjectBullets","sidebarWidth","maxProjects"
]);
const BOOLEAN_KEYS = new Set([
  "enableIcons","underlineLinks","sectionTitlesUppercase","showGraduationDate","noHyperlinks","showLocation",
  "showPhoneNumber","showWebsite","showGithub","showLinkedin","showExecutiveSummary","showJobTitle",
  "showProjectTechStack","showProjectGithub","showProjectLive"
]);
const STRING_KEYS = new Set(["dividerPosition","type","execTemplateId","jobTitle"]);
const ARRAY_STRING_KEYS = new Set(["sectionsOrder"]);

function stringArray(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string").slice(0, limit);
}

export function sanitizeTemplateConfig(input: unknown): TemplateConfig {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const source = input as Record<string, unknown>;
  const safe: Record<string, unknown> = {};
  for (const key of TEMPLATE_STYLE_KEYS) {
    if (!(key in source) || ["__proto__", "prototype", "constructor"].includes(String(key))) continue;
    const value = source[key];
    if (NUMBER_KEYS.has(key)) {
      if (typeof value === "number" && Number.isFinite(value)) {
        const min = key === "maxProjects" ? 2 : 0;
        const max = key === "maxProjects" ? 4 : key.startsWith("fontSize") ? 30 : 1000;
        safe[key] = Math.max(min, Math.min(max, value));
      }
    } else if (BOOLEAN_KEYS.has(key)) {
      if (typeof value === "boolean") safe[key] = value;
    } else if (key === "borderColor" || key === "titleColor") {
      if (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value)) safe[key] = value;
    } else if (STRING_KEYS.has(key)) {
      if (typeof value === "string") safe[key] = value.slice(0, 200);
    } else if (ARRAY_STRING_KEYS.has(key)) {
      safe[key] = stringArray(value, 20);
    }
  }
  if (typeof source.jobTitle === "string") safe.jobTitle = source.jobTitle.slice(0, 60);
  if (typeof source.maxProjects === "number" && Number.isFinite(source.maxProjects)) {
    safe.maxProjects = Math.max(2, Math.min(4, Math.round(source.maxProjects)));
  }
  for (const key of ["projectOrder","hiddenProjectIds","skillCategoryOrder"] as const) {
    if (key in source) safe[key] = stringArray(source[key], key === "projectOrder" ? 100 : 100);
  }
  return safe as TemplateConfig;
}

export function captureTemplateConfig(builderState: Record<string, unknown>, resumeData: Record<string, unknown> | null): TemplateConfig {
  const source: Record<string, unknown> = { ...builderState };
  const projects = Array.isArray(resumeData?.projects) ? resumeData.projects as Array<Record<string, unknown>> : [];
  source.projectOrder = projects.map((project) => String(project._id || "")).filter(Boolean);
  source.hiddenProjectIds = [];
  const skills = Array.isArray(resumeData?.skillsData) ? resumeData.skillsData as Array<Record<string, unknown>> : [];
  source.skillCategoryOrder = skills.map((skill) => String(skill.category || "")).filter(Boolean);
  return sanitizeTemplateConfig(source);
}

function reorderByIds<T extends Record<string, unknown>>(items: T[], ids: string[], idOf: (item: T) => string): T[] {
  void ids;
  const chosen = ids.map((id) => items.find((item) => idOf(item) === id)).filter((item): item is T => Boolean(item));
  const chosenIds = new Set(chosen.map(idOf));
  return [...chosen, ...items.filter((item) => !chosenIds.has(idOf(item)))];
}

export function applyTemplateConfig(template: { config?: unknown } | null, resumeData: Record<string, unknown>, currentConfig: Record<string, unknown>): { config: Record<string, unknown>; resumeData: Record<string, unknown> } {
  const safe = sanitizeTemplateConfig(template?.config || {});
  const config = { ...defaultResumeConfig, ...currentConfig, ...safe };
  const nextResume = { ...resumeData };
  if (Array.isArray(resumeData.projects)) {
    nextResume.projects = reorderByIds(resumeData.projects as Array<Record<string, unknown>>, safe.projectOrder || [], (project) => String(project._id || ""));
  }
  if (Array.isArray(resumeData.skillsData)) {
    nextResume.skillsData = reorderByIds(resumeData.skillsData as Array<Record<string, unknown>>, safe.skillCategoryOrder || [], (skill) => String(skill.category || ""));
  }
  if (typeof safe.maxProjects === "number") config.maxProjects = Math.max(2, Math.min(4, safe.maxProjects));
  return { config, resumeData: nextResume };
}
