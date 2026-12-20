import type { JobExtraction } from "./schema";

export interface AiProviderInput {
  text: string;
  mimeType?: string;
  bytes?: Buffer;
  profileDigest: unknown;
}

export interface AiProvider {
  extractAndSelect(input: AiProviderInput): Promise<JobExtraction>;
}
