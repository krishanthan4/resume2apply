import assert from "node:assert/strict";
import { applyTemplateConfig, captureTemplateConfig, sanitizeTemplateConfig } from "../../app/utils/resumeTemplateConfig";

const sanitized = sanitizeTemplateConfig({ fontSizeBase: 999, borderColor: "red", enableIcons: "yes", __proto__: { polluted: true }, projectOrder: ["p2", 5, "p1"], jobTitle: "x".repeat(100) });
assert.equal(sanitized.fontSizeBase, 30);
assert.equal("borderColor" in sanitized, false);
assert.equal("enableIcons" in sanitized, false);
assert.deepEqual((sanitized.projectOrder || []), ["p2", "p1"]);
assert.equal((sanitized.jobTitle as string).length, 60);
assert.equal(sanitizeTemplateConfig({ maxProjects: 1 }).maxProjects, 1);
assert.equal(sanitizeTemplateConfig({ maxProjects: 7 }).maxProjects, 7);
assert.equal(sanitizeTemplateConfig({ maxProjects: 12 }).maxProjects, 10);

const projects = [{ _id: "p1", title: "One" }, { _id: "p2", title: "Two" }, { _id: "p3", title: "Three" }];
const skills = [{ category: "Backend", items: ["Java"] }, { category: "Frontend", items: ["React"] }];
const resumeData = { projects, skillsData: skills };
const captured = captureTemplateConfig({ fontSizeBase: 12, maxProjects: 3, borderColor: "#123456" }, resumeData);
const applied = applyTemplateConfig({ config: { ...captured, projectOrder: ["p2", "p3"] } }, resumeData, {});
assert.deepEqual((applied.resumeData.projects as Array<{_id:string}>).map((item) => item._id), ["p2", "p3", "p1"]);
assert.equal(resumeData.projects[0]._id, "p1");
assert.equal(applied.config.maxProjects, 3);
assert.equal(applyTemplateConfig({ config: { maxProjects: 7 } }, resumeData, {}).config.maxProjects, 7);

console.log("resumeTemplateConfig tests passed");
