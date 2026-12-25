import { GoogleGenAI } from "@google/genai";
import type { AiProvider, AiProviderInput } from "./provider";
import { JobExtractionSchema, geminiResponseSchema, type JobExtraction } from "./schema";
import { EXTRACTION_SYSTEM_PROMPT } from "./prompt";
import { EXEC_SUMMARY_SYSTEM_PROMPT, COVER_LETTER_SYSTEM_PROMPT, buildExecSummaryUserPrompt, buildCoverLetterUserPrompt } from "./generatePrompts";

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
    const parts: { text: string }[] = [];
    if (input.needsExecSummary) parts.push({ text: `${EXEC_SUMMARY_SYSTEM_PROMPT}\n\n${buildExecSummaryUserPrompt(input.roleFamily, input.roleKeywords, profileFacts, input.jobContext)}${input.retryInstructions?.execSummary ? `\n\nREVISION REQUIRED: ${input.retryInstructions.execSummary}` : ""}` });
    if (input.needsCoverLetter) parts.push({ text: `${COVER_LETTER_SYSTEM_PROMPT}\n\n${buildCoverLetterUserPrompt(input.roleFamily, input.roleKeywords, profileFacts, input.jobContext)}${input.retryInstructions?.coverLetter ? `\n\nREVISION REQUIRED: ${input.retryInstructions.coverLetter}` : ""}` });

    for (const model of models) {
      try {
        const result: Record<string, unknown> = {};
        for (const part of parts) {
          const response = await this.ai.models.generateContent({
            model,
            contents: [{ role: "user", parts: [part] }],
            config: { temperature: 0.2, responseMimeType: "application/json", abortSignal: AbortSignal.timeout(40000) },
          });
          if (!response.text) continue;
          const parsed = JSON.parse(response.text) as Record<string, unknown>;
          if (input.needsExecSummary && "detailedSummary" in parsed) Object.assign(result, { execSummary: parsed });
          if (input.needsCoverLetter && "body" in parsed) Object.assign(result, { coverLetter: parsed });
        }
        return result;
      } catch {
        // Try the next model in the existing fallback list.
      }
    }
    throw new AiUnavailableError();
  }
}
