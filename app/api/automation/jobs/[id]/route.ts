import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import { requireAutomation } from "@/app/lib/automationAuth";
import { dedupeKey } from "@/app/utils/automation/dedupe";
import { buildTelegramForJob } from "@/app/utils/automation/telegram";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAutomation(request);
  if (!auth.ok) return NextResponse.json({ status: auth.statusName }, { status: auth.status });
  await dbConnect();
  const { id } = await context.params;
  const body = await request.json();
  const email = String(body.companyEmail || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ status: "bad_request" }, { status: 400 });

  const job = await Job.findOne({ _id: id, userId: auth.identity.userId, approvalStatus: "pending" });
  if (!job) return NextResponse.json({ status: "already_decided" }, { status: 409 });
  const key = dedupeKey(job.companyName, job.appliedJobPosition, email);

  try {
    job.companyEmail = email;
    job.automation.emailSource = "text";
    job.automation.dedupeKey = key;
    await job.save();
  } catch (error: unknown) {
    if ((error as { code?: number })?.code === 11000) return NextResponse.json({ status: "duplicate" }, { status: 409 });
    throw error;
  }

  return NextResponse.json({ status: "updated", telegram: buildTelegramForJob(job) });
}
