import type { JobExtraction } from "./schema";

export interface AiProviderInput {
  text: string;
  mimeType?: string;
  bytes?: Buffer;
  profileDigest: unknown;
}

export interface GeneratedBundle {
  execSummary?: { title: string; shortSummary: string; detailedSummary: string };
  coverLetter?: { name: string; subject: string; body: string };
}

export interface AiProvider {
  extractAndSelect(input: AiProviderInput): Promise<JobExtraction>;
  generateTemplates?(input: { roleFamily: string; roleKeywords: string[]; jobContext: string; profileFacts: unknown; needsExecSummary: boolean; needsCoverLetter: boolean; needsResumeTemplate: boolean; retryInstructions?: { execSummary?: string; coverLetter?: string } }): Promise<GeneratedBundle>;
}
