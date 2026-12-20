/* eslint-disable @typescript-eslint/no-explicit-any */
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import { computeSmartSlot } from "../app/utils/applicationEmail";
import { buildResumePayload } from "../app/utils/buildResumePayload";

function testSlot(iso: string, expected: string) {
  const actual = computeSmartSlot(new Date(iso), "Asia/Colombo");
  const actualIso = DateTime.fromJSDate(actual, { zone: "Asia/Colombo" }).toISO({ includeOffset: true, suppressMilliseconds: true });
  assert.equal(actualIso, expected);
}

testSlot("2026-12-21T07:00:00+05:30", "2026-12-21T08:45:00+05:30");
testSlot("2026-12-21T09:30:00+05:30", "2026-12-21T11:58:00+05:30");
testSlot("2026-12-21T13:00:00+05:30", "2026-12-22T08:45:00+05:30");
testSlot("2026-12-25T13:00:00+05:30", "2026-12-28T08:45:00+05:30");
testSlot("2026-12-26T10:00:00+05:30", "2026-12-28T08:45:00+05:30");
testSlot("2026-12-20T10:00:00+05:30", "2026-12-21T08:45:00+05:30");

const resumeContent = {
  projects: [
    { _id: "p1", title: "One" },
    { _id: "p2", title: "Two" },
    { _id: "p3", title: "Three" },
  ],
  skillsData: [
    { category: "Languages", skills: ["TypeScript"] },
    { category: "Databases", skills: ["MongoDB"] },
  ],
};
const payload = buildResumePayload({ resumeContent, projectOrder: ["p3", "p2", "p1", "p9"] as string[], skillCategoryOrder: ["Databases"], execSummaryText: "Summary" });
assert.deepEqual(payload.projects.map((project: any) => project._id), ["p3", "p2", "p1"]);
assert.equal(payload.maxProjects, 3);
assert.deepEqual(payload.skillsData.map((item: any) => item.category), ["Databases", "Languages"]);
assert.equal(payload.skillsData.length, 2);
console.log("schedule and resume payload tests passed");
