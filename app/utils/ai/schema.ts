import { z } from "zod";
import { Type, type Schema } from "@google/genai";

export const JobExtractionSchema = z.object({
  isJobPost: z.boolean(),
  confidence: z.number().min(0).max(1),
  company: z.string().nullable(),
  position: z.string().nullable(),
  location: z.string().nullable(),
  applyEmail: z.string().nullable(),
  applyEmailAlternatives: z.array(z.string()),
  applyUrl: z.string().nullable(),
  subjectInstruction: z.string().nullable(),
  deadline: z.string().nullable(),
  requirements: z.array(z.string()),
  jobDescription: z.string(),
  companyDetails: z.string().nullable(),
  selection: z.object({
    execSummaryId: z.string(),
    coverLetterId: z.string(),
    projectIds: z.array(z.string()),
    skillCategoryOrder: z.array(z.string()),
    headline: z.string().nullable(),
    matchScore: z.number().min(0).max(100),
    matchNotes: z.string(),
    missingRequirements: z.array(z.string()),
  }),
});

export type JobExtraction = z.infer<typeof JobExtractionSchema>;

const nullableString = (description: string): Schema => ({ type: Type.STRING, nullable: true, description });

export const geminiResponseSchema: Schema = {
  type: Type.OBJECT,
  required: ["isJobPost", "confidence", "company", "position", "location", "applyEmail", "applyEmailAlternatives", "applyUrl", "subjectInstruction", "deadline", "requirements", "jobDescription", "companyDetails", "selection"],
  properties: {
    isJobPost: { type: Type.BOOLEAN }, confidence: { type: Type.NUMBER },
    company: nullableString("Company name"), position: nullableString("Job position"),
    location: nullableString("Location"), applyEmail: nullableString("Primary apply email"),
    applyEmailAlternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
    applyUrl: nullableString("Apply URL"), subjectInstruction: nullableString("Exact subject instruction"),
    deadline: nullableString("ISO deadline"), requirements: { type: Type.ARRAY, items: { type: Type.STRING } },
    jobDescription: { type: Type.STRING }, companyDetails: nullableString("Company details"),
    selection: {
      type: Type.OBJECT,
      required: ["execSummaryId", "coverLetterId", "projectIds", "skillCategoryOrder", "headline", "matchScore", "matchNotes", "missingRequirements"],
      properties: {
        execSummaryId: { type: Type.STRING }, coverLetterId: { type: Type.STRING },
        projectIds: { type: Type.ARRAY, items: { type: Type.STRING } },
        skillCategoryOrder: { type: Type.ARRAY, items: { type: Type.STRING } },
        headline: nullableString("Generic headline"), matchScore: { type: Type.NUMBER },
        matchNotes: { type: Type.STRING }, missingRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
    },
  },
};
