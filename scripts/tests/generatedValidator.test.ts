import assert from "node:assert/strict";
import { validateGeneratedCoverLetter, validateGeneratedSummary } from "../../app/utils/ai/generatedValidator";

const profileFacts = {
  currentJobTitle: "",
  skillCategories: [{ category: "Backend", skills: ["Node.js", "PostgreSQL"] }],
  projects: [],
  experience: [],
};

const summary = validateGeneratedSummary({
  title: "IT Support Specialist",
  shortSummary: "Experienced in Software support and NodeJS services.",
  detailedSummary: "Support work includes RESTful APIs, Agile teams, and PostgreSQL maintenance.",
}, profileFacts);
assert.equal(summary.ok, true);

const ungroundedSummary = validateGeneratedSummary({
  title: "Backend Developer",
  shortSummary: "Built services with Kubernetes and Terraform.",
  detailedSummary: "Managed Kubernetes clusters in production.",
}, profileFacts);
assert.equal(ungroundedSummary.ok, false);

const shortCoverLetter = validateGeneratedCoverLetter({
  name: "Backend Developer",
  subject: "Application for {{position}} at {{company}}",
  body: "Hello {{company}} team,\n\nI would welcome the chance to discuss this role.\n\nBest regards,",
});
assert.equal(shortCoverLetter.ok, false);
if (!shortCoverLetter.ok) assert.equal(shortCoverLetter.reason, "Cover letter must contain at least 80 words");

const validCoverLetter = validateGeneratedCoverLetter({
  name: "Backend Developer",
  subject: "Application for {{position}} at {{company}}",
  body: [
    "Hello {{company}} team,",
    "I'm applying for the {{position}} role because my recent backend work lines up with what your team needs. I've spent my recent projects building APIs with Node.js and PostgreSQL, focusing on clean data models and reliable endpoints.",
    "In one project, I designed and maintained REST services backed by PostgreSQL, handling validation, error handling, and deployment. In another, I structured database queries and background tasks so the application stayed responsive under load.",
    "I'd welcome a quick conversation about how my backend experience could help your team. My CV is attached.",
    "Best regards,",
  ].join("\n\n"),
});
assert.equal(validCoverLetter.ok, true);

console.log("generatedValidator tests passed");