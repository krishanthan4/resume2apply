import { GoogleGenAI, Type, type Schema } from "@google/genai";
import type { AiProvider, AiProviderInput } from "./provider";
import { JobExtractionSchema, geminiResponseSchema, type JobExtraction } from "./schema";
import { EXTRACTION_SYSTEM_PROMPT } from "./prompt";
import { EXEC_SUMMARY_SYSTEM_PROMPT, COVER_LETTER_SYSTEM_PROMPT, buildExecSummaryUserPrompt, buildCoverLetterUserPrompt } from "./generatePrompts";

const execSummaryResponseSchema: Schema = {
  type: Type.OBJECT,
  required: ["title", "shortSummary", "detailedSummary"],
  properties: {
    title: { type: Type.STRING },
    shortSummary: { type: Type.STRING },
    detailedSummary: { type: Type.STRING },
  },
};

const coverLetterResponseSchema: Schema = {
  type: Type.OBJECT,
  required: ["name", "subject", "body"],
  properties: {
    name: { type: Type.STRING },
    subject: { type: Type.STRING },
    body: { type: Type.STRING },
  },
};

export class AiUnavailableError extends Error {
  constructor(message = "AI unavailable") { super(message); this.name = "AiUnavailableError"; }
}

export class GeminiProvider implements AiProvider {
  private ai: GoogleGenAI;

  constructor(apiKey = process.env.GEMINI_API_KEY) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async extractAndSelect(input: AiProviderInput): Promise<JobExtraction> {
    const models = (process.env.GEMINI_MODELS || "gemini-2.5-flash,gemini-2.5-flash-lite")
      .split(",").map((model) => model.trim()).filter(Boolean);

    let lastError: unknown;
    for (const model of models) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const parts: { text?: string; inlineData?: { mimeType: string; data: string } }[] = [{ text: `${EXTRACTION_SYSTEM_PROMPT}\n\nPROFILE_DIGEST:\n${JSON.stringify(input.profileDigest)}\n\nSOURCE_TEXT:\n${input.text || ""}` }];
          if (input.bytes && input.mimeType) {
            parts.push({ inlineData: { mimeType: input.mimeType, data: input.bytes.toString("base64") } });
          }

          const request = this.ai.models.generateContent({
            model,
            contents: [{ role: "user", parts }],
            config: {
              temperature: 0.2,
              responseMimeType: "application/json",
              responseSchema: geminiResponseSchema,
              abortSignal: AbortSignal.timeout(40000),
            },
          });
          const response = await request;
          const text = response.text;
          if (!text) throw new Error("Empty Gemini response");
          return JobExtractionSchema.parse(JSON.parse(text));
        } catch (error: unknown) {
          lastError = error;
          const status = (error as { status?: number })?.status;
          const retryable = status === 429 || (typeof status === "number" && status >= 500);
          if (!retryable && attempt === 0) break;
          await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
        }
      }
    }

    throw new AiUnavailableError(lastError instanceof Error ? lastError.message : "AI unavailable");
  }

  async generateTemplates(input: { roleFamily: string; roleKeywords: string[]; jobContext: string; profileFacts: unknown; needsExecSummary: boolean; needsCoverLetter: boolean; needsResumeTemplate: boolean; retryInstructions?: { execSummary?: string; coverLetter?: string } }) {
    const models = (process.env.GEMINI_MODELS || "gemini-2.5-flash,gemini-2.5-flash-lite")
      .split(",").map((model) => model.trim()).filter(Boolean);
    const profileFacts = input.profileFacts as Parameters<typeof buildExecSummaryUserPrompt>[2];
    const tasks: Array<{ key: "execSummary" | "coverLetter"; text: string; schema: Schema }> = [];
    if (input.needsExecSummary) {
      tasks.push({
        key: "execSummary",
        text: `${EXEC_SUMMARY_SYSTEM_PROMPT}\n\n${buildExecSummaryUserPrompt(input.roleFamily, input.roleKeywords, profileFacts, input.jobContext)}${input.retryInstructions?.execSummary ? `\n\nREVISION REQUIRED: ${input.retryInstructions.execSummary}` : ""}`,
        schema: execSummaryResponseSchema,
      });
    }
    if (input.needsCoverLetter) {
      tasks.push({
        key: "coverLetter",
        text: `${COVER_LETTER_SYSTEM_PROMPT}\n\n${buildCoverLetterUserPrompt(input.roleFamily, input.roleKeywords, profileFacts, input.jobContext)}${input.retryInstructions?.coverLetter ? `\n\nREVISION REQUIRED: ${input.retryInstructions.coverLetter}` : ""}`,
        schema: coverLetterResponseSchema,
      });
    }
    if (tasks.length === 0) return {};

    for (const model of models) {
      try {
        const entries = await Promise.all(tasks.map(async (task) => {
          const response = await this.ai.models.generateContent({
            model,
            contents: [{ role: "user", parts: [{ text: task.text }] }],
            config: { temperature: 0.55, responseMimeType: "application/json", responseSchema: task.schema, abortSignal: AbortSignal.timeout(40000) },
          });
          if (!response.text) return null;
          const raw = JSON.parse(response.text) as unknown;
          const parsed = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | undefined;
          return parsed ? [task.key, parsed] as const : null;
        }));
        const result: Record<string, unknown> = {};
        for (const entry of entries) {
          if (entry) result[entry[0]] = entry[1];
        }
        return result;
      } catch {
        // Try the next model in the existing fallback list.
      }
    }
    throw new AiUnavailableError();
  }
}
