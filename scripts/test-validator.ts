import assert from "node:assert/strict";
import { validateSelection } from "../app/utils/ai/selectionValidator";

const profile = {
  execSummaryTemplates: [{ id: "general1", title: "General Executive Summary" }, { id: "exec2", title: "Engineering" }],
  coverLetterTemplates: [{ id: "cover1", name: "General" }],
  projects: [{ id: "p1", title: "One" }, { id: "p2", title: "Two" }],
  skillCategories: [{ category: "Languages", skills: ["JavaScript"] }],
};

const extracted = {
  isJobPost: true,
  confidence: 0.9,
  company: "Example",
  position: "Developer",
  location: null,
  applyEmail: "BAD@@EMAIL",
  applyEmailAlternatives: ["bad"],
  applyUrl: null,
  subjectInstruction: null,
  deadline: null,
  requirements: [],
  jobDescription: "A job",
  companyDetails: null,
  selection: {
    execSummaryId: "fake",
    coverLetterId: "fake",
    projectIds: ["fake", "p2", "p2"],
    skillCategoryOrder: ["Fake", "Languages"],
    headline: "Senior Lead Engineer",
    matchScore: 80,
    matchNotes: "Good fit",
    missingRequirements: ["Cloud"],
  },
};

const validated = validateSelection(extracted as never, profile, "Please email jobs@example.com");
assert.equal(validated.selection.execSummaryId, "general1");
assert.equal(validated.selection.coverLetterId, "cover1");
assert.deepEqual(validated.selection.projectIds, ["p1", "p2"]);
assert.deepEqual(validated.selection.skillCategoryOrder, ["Languages"]);
assert.equal(validated.selection.headline, null);
assert.equal(validated.applyEmail, null);
console.log("selection validator tests passed");
