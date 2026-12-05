import { lineId, type LineSpaces } from "./lineSpacing";

export type EditorLine = { id: string; text: string; section?: string };

// Lists the resume lines in PDF order. Keep the filters in step with MainResumePage and its sections.
export default function getEditorLines(data: any): EditorLine[] {
  const isSingle = data?.type === "single";
  const lines: EditorLine[] = [{ id: lineId.header(), text: data?.personalDetails?.name || "Header" }];
  const order: string[] = data?.sectionsOrder || ["executiveSummary", "experience", "projects", "skills", "education"];

  for (const name of order) {
    const start = lines.length;
    let title = "";

    if (name === "executiveSummary" && data?.showExecutiveSummary !== false && data?.sections?.executiveSummaryEnabled !== false) {
      const summary = data?.generalExecutiveSummary;
      const text = data?.selectedExecutiveSummaryText
        || (isSingle && summary?.shortSummary)
        || summary?.detailedSummary || summary?.content;
      title = "Executive Summary";
      if (text) lines.push({ id: lineId.summary(), text });
    }

    if (name === "experience" && data?.sections?.experienceEnabled !== false) {
      title = "Experience";
      const limit = data?.maxExperienceBullets ?? (isSingle ? 3 : 7);
      data?.experiences?.forEach((exp: any, i: number) => {
        lines.push({ id: lineId.expHead(exp, i), text: [exp.company, exp.title].filter(Boolean).join(": ") });
        (limit ? exp.achievements?.slice(0, limit) : exp.achievements)?.forEach((point: string, j: number) =>
          lines.push({ id: lineId.expBullet(exp, i, j), text: `• ${point}` }));
      });
    }

    if (name === "projects" && data?.sections?.projectsEnabled !== false) {
      title = "Projects";
      const limit = data?.maxProjectBullets ?? (isSingle ? 3 : 4);
      const showTech = data?.showProjectTechStack !== false && data?.projectsConfig?.enableTechStack !== false;
      data?.projects?.slice(0, isSingle ? 2 : (data?.maxProjects ?? 4)).forEach((proj: any, i: number) => {
        lines.push({ id: lineId.projHead(proj, i), text: proj.title });
        if (showTech && proj.techStack) lines.push({ id: lineId.projTech(proj, i), text: `• Tech stack: ${proj.techStack}` });
        (limit ? proj.description?.slice(0, limit) : proj.description)?.forEach((point: string, j: number) =>
          lines.push({ id: lineId.projBullet(proj, i, j), text: `• ${point}` }));
      });
    }

    if (name === "skills" && data?.sections?.skillsEnabled !== false && data?.skillsData?.length > 0) {
      title = "Skills";
      const custom = isSingle ? [data.customSkillBullet1, data.customSkillBullet2] : [];
      custom.forEach((text, i) => { if (text) lines.push({ id: lineId.skill(`custom${i + 1}`), text }); });

      if (!custom.some(Boolean)) {
        const allowed = ["programming languages", "technologies", "databases"];
        const skills = isSingle
          ? data.skillsData.filter((c: any) => allowed.some((a) => c.category.toLowerCase().includes(a)))
          : data.skillsData;
        const shown = isSingle ? skills.slice(0, data?.singlePageConfig?.skillsLimit || 2) : skills;
        shown.forEach((c: any, i: number) =>
          lines.push({ id: lineId.skill(c._id ?? i), text: `${c.category}: ${c.skills?.join(", ")}` }));
      }
    }

    if (name === "education" && data?.sections?.educationEnabled !== false) {
      title = "Education";
      data?.educations?.forEach((edu: any, i: number) =>
        lines.push({ id: lineId.edu(edu, i), text: [edu.degree, edu.institution].filter(Boolean).join(", ") }));
    }

    if (lines[start]) lines[start].section = title;
  }

  return lines;
}

// Space after the very last line has nothing to push, so it would only add a blank page.
export function withoutTrailingSpace(data: any): LineSpaces {
  const spaces: LineSpaces = data?.lineSpaces || {};
  try {
    const lines = getEditorLines(data);
    const lastId = lines[lines.length - 1]?.id;
    if (!lastId || spaces[lastId] === undefined) return spaces;
    const next = { ...spaces };
    delete next[lastId];
    return next;
  } catch {
    // Never block PDF generation because the line list could not be built.
    return spaces;
  }
}
