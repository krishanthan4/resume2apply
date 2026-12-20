import fs from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";
const key = process.env.AUTOMATION_API_KEY;
const fixtures = path.resolve("automation/fixtures");

if (!key || key.length < 32) {
  console.log("NOT EXERCISED: AUTOMATION_API_KEY is missing or shorter than 32 characters.");
  process.exit(0);
}

for (const name of await fs.readdir(fixtures)) {
  if (!name.endsWith(".txt")) continue;
  const text = await fs.readFile(path.join(fixtures, name), "utf8");
  const form = new FormData();
  form.set("text", text.trim());
  form.set("source", "telegram");
  try {
    const response = await fetch(`${baseUrl}/api/automation/ingest`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
    const json = await response.json();
    console.log(`${name}: status=${json.status} email=${json.extracted?.applyEmail || "-"} templates=${json.telegram?.text ? "returned" : "-"}`);
  } catch (error) {
    console.log(`${name}: NOT EXERCISED - ${error instanceof Error ? error.message : String(error)}`);
  }
}
