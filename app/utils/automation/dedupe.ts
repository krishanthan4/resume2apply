import crypto from "node:crypto";

export function normalizeAutomationText(value?: string | null): string {
  return String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ");
}

export function dedupeKey(company?: string | null, position?: string | null, email?: string | null): string {
  const companyValue = normalizeAutomationText(company);
  const positionValue = normalizeAutomationText(position);
  const emailValue = String(email || "").trim().toLowerCase();
  return crypto.createHash("sha1").update(`${companyValue}|${positionValue}|${emailValue}`).digest("hex");
}
