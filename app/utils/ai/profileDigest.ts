/* eslint-disable @typescript-eslint/no-explicit-any */
export function buildProfileDigest(resumeContent: any, execTemplates: any[], coverTemplates: any[], resumeTemplates: any[] = []) {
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
    resumeTemplates: resumeTemplates.slice(0, 30).map((template: any) => ({
      id: String(template._id), name: template.name || "", description: String(template.description || "").slice(0, 150), keywords: Array.from(new Set((template.keywords || []).map((item: unknown) => String(item).toLowerCase()))).slice(0, 20),
    })),
  };
}
