import assert from "node:assert/strict";
import { validateGeneratedCoverLetter, validateGeneratedSummary } from "../../app/utils/ai/generatedValidator";

const profileFacts = {
  currentJobTitle: "",
  skillCategories: [],
  projects: [],
  experience: [],
};

const summary = validateGeneratedSummary({
  title: "Backend Developer",
  shortSummary: "Experienced in production systems.",
  detailedSummary: "Support work includes maintenance and clear communication.",
}, profileFacts);
assert.equal(summary.ok, true);

const shortCoverLetter = validateGeneratedCoverLetter({
  name: "Backend Developer",
  subject: "Application for {{position}} at {{company}}",
  body: "Hello {{company}} team,\n\nI would welcome the chance to discuss this role.\n\nBest regards,",
});
assert.equal(shortCoverLetter.ok, false);
if (!shortCoverLetter.ok) assert.equal(shortCoverLetter.reason, "Cover letter must contain at least 150 words");

console.log("generatedValidator tests passed");