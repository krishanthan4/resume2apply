/* eslint-disable @typescript-eslint/no-explicit-any */
export function buildProfileDigest(resumeContent: any, execTemplates: any[], coverTemplates: any[]) {
  const projects = (resumeContent?.projects || []).map((project: any) => ({
    id: String(project._id),
    title: project.title || "",
    techStack: project.techStack || "",
    firstBullet: String(project.description?.[0] || "").slice(0, 160),
  }));
  const skillCategories = (resumeContent?.skillsData || []).map((category: any) => ({
    category: String(category.category || ""),
    skills: Array.isArray(category.skills) ? category.skills : [],
  }));
  return {
    projects,
    skillCategories,
    execSummaryTemplates: execTemplates.map((template: any) => ({
      id: String(template._id), title: template.title || "", first200: String(template.detailedSummary || template.shortSummary || template.content || "").slice(0, 200),
    })),
    coverLetterTemplates: coverTemplates.map((template: any) => ({
      id: String(template._id), name: template.name || "", first150: String(template.body || "").slice(0, 150),
    })),
    currentJobTitle: resumeContent?.personalDetails?.jobTitle || "",
  };
}
