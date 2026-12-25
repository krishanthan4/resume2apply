import assert from "node:assert/strict";
import { validateSelection } from "../../app/utils/ai/selectionValidator";

function selectionFor(projectIds: string[], selectedProjectIds: string[]) {
  return validateSelection({
    isJobPost: true,
    confidence: 1,
    company: "Example",
    position: "Developer",
    location: null,
    applyEmail: null,
    applyEmailAlternatives: [],
    applyUrl: null,
    subjectInstruction: null,
    deadline: null,
    requirements: [],
    jobDescription: "",
    companyDetails: null,
    roleFamily: "Developer",
    roleKeywords: [],
    selection: {
      execSummaryId: "",
      coverLetterId: "",
      projectIds: selectedProjectIds,
      skillCategoryOrder: [],
      headline: null,
      resumeTemplateId: "",
      resumeTemplateMatch: "none",
      execSummaryMatch: "none",
      coverLetterMatch: "none",
      matchScore: 0,
      matchNotes: "",
      missingRequirements: [],
    },
  }, { projects: projectIds.map((id) => ({ id })) }, "");
}

assert.deepEqual(selectionFor(["p1", "p2", "p3", "p4", "p5", "p6"], ["p3", "p2"]).selection.projectIds, ["p3", "p2", "p1", "p4", "p5"]);
assert.deepEqual(selectionFor(["p1", "p2", "p3"], ["p3"]).selection.projectIds, ["p3", "p1", "p2"]);

console.log("automationProjectSelection tests passed");