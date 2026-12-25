export type ValidationResult<T> = { ok: true; value: T } | { ok: false; reason: string };

export type ProfileFacts = {
  currentJobTitle: string;
  skillCategories: Array<{ category: string; skills: string[] }>;
  projects: Array<{ title: string; techStack: string }>;
  experience: Array<{ title: string; achievements: string[] }>;
};

const PII_OR_URL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|https?:\/\/|www\.|\b(?:\+?\d[\d ()-]{7,}\d)\b/i;
const unknownPlaceholder = /\{\{(?!company|position\}\})[^}]*\}\}/g;

function cleanText(text: unknown): string {
  if (typeof text !== "string") return "";
  return text
    .replace(/\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/[*_`>#]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function hasAllowedPlaceholders(text: string) {
  const matches = text.match(/\{\{[^}]+\}\}/g) || [];
  return matches.every((match) => match === "{{company}}" || match === "{{position}}") && !unknownPlaceholder.test(text);
}

function sentenceTruncate(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const clipped = text.slice(0, limit + 1);
  const sentence = clipped.match(/^.*[.!?](?:\s|$)/);
  if (sentence && sentence[0].trim().length >= limit * 0.6) return sentence[0].trim();
  return text.slice(0, limit).replace(/\s+\S*$/, "").trim();
}

function truncateWordsAtSentenceBoundary(text: string, limit: number): string {
  const words = text.split(/\s+/);
  if (words.length <= limit) return text;
  const clipped = words.slice(0, limit).join(" ");
  const lastSentenceEnd = Math.max(clipped.lastIndexOf("."), clipped.lastIndexOf("!"), clipped.lastIndexOf("?"));
  if (lastSentenceEnd > 0) return clipped.slice(0, lastSentenceEnd + 1).trim();
  return clipped;
}

export function validateGeneratedSummary(raw: unknown, profileFacts: ProfileFacts): ValidationResult<{ title: string; shortSummary: string; detailedSummary: string }> {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "Summary output is not an object" };
  const value = raw as Record<string, unknown>;
  const title = cleanText(value.title).slice(0, 60);
  const shortSummary = cleanText(value.shortSummary);
  const detailedSummary = cleanText(value.detailedSummary);
  if (!title || !shortSummary || !detailedSummary) return { ok: false, reason: "Summary contains empty fields" };
  if (shortSummary.length > 220 * 1.3 || detailedSummary.length > 650 * 1.3) return { ok: false, reason: "Summary is overlong" };
  const text = `${title} ${shortSummary} ${detailedSummary}`;
  if (PII_OR_URL.test(text) || !hasAllowedPlaceholders(text)) return { ok: false, reason: "Summary contains PII, URL, phone, or unknown placeholder" };
  const shortText = sentenceTruncate(shortSummary, 220);
  const detailedText = sentenceTruncate(detailedSummary, 650);
  const profileText = JSON.stringify(profileFacts).toLowerCase();
  const tokens = text.matchAll(/[A-Z][A-Za-z0-9+#.-]{2,}/g);
  const generic = new Set(["CV","Developer","Engineer","Backend","Frontend","Full","Stack","Application","Company","Position","Professional","Experience","Technology","Systems"]);
  for (const match of tokens) {
    const token = match[0];
    const precedingText = text.slice(0, match.index);
    if (!precedingText.trim() || /[.!?]\s*$/.test(precedingText)) continue;
    if (generic.has(token) || /^[A-Z][a-z]+$/.test(token) && /^(The|A|An|For|With|Based|Experienced|Professional|Strong|Dedicated)$/.test(token)) continue;
    if (!profileText.includes(token.toLowerCase())) return { ok: false, reason: `Summary names ungrounded technology or term: ${token}` };
  }
  return { ok: true, value: { title, shortSummary: shortText, detailedSummary: detailedText } };
}

export function validateGeneratedCoverLetter(raw: unknown): ValidationResult<{ name: string; subject: string; body: string }> {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "Cover letter output is not an object" };
  const value = raw as Record<string, unknown>;
  const name = cleanText(value.name).slice(0, 60);
  const subject = cleanText(value.subject).replace(/\n/g, " ").slice(0, 120);
  const body = cleanText(value.body);
  if (!name || !subject || !body) return { ok: false, reason: "Cover letter contains empty fields" };
  if (body.length > 220 * 12 * 1.3) return { ok: false, reason: "Cover letter is overlong" };
  const text = `${name} ${subject} ${body}`;
  if (PII_OR_URL.test(text) || !hasAllowedPlaceholders(text)) return { ok: false, reason: "Cover letter contains PII, URL, phone, or unknown placeholder" };
  const wordCount = body.split(/\s+/).filter(Boolean).length;
  if (wordCount < 150) return { ok: false, reason: "Cover letter must contain at least 150 words" };
  if (wordCount > 220 * 1.3) return { ok: false, reason: "Cover letter word count is overlong" };
  const trimmedBody = wordCount > 220 ? truncateWordsAtSentenceBoundary(body, 220) : body;
  if (trimmedBody.split(/\s+/).filter(Boolean).length < 150) return { ok: false, reason: "Cover letter could not be shortened while retaining the minimum word count" };
  return { ok: true, value: { name, subject, body: trimmedBody } };
}
