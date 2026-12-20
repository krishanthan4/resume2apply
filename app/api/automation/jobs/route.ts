import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import { requireAutomation } from "@/app/lib/automationAuth";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  const auth = await requireAutomation(request);
  if (!auth.ok) return NextResponse.json({ status: auth.statusName }, { status: auth.status });
  await dbConnect();
  const jobs = await Job.find({ userId: auth.identity.userId, approvalStatus: "pending" }).sort({ createdAt: -1 }).limit(20);
  return NextResponse.json({
    status: "ok",
    jobs: jobs.map((job) => ({ id: String(job._id), company: job.companyName, position: job.appliedJobPosition, email: job.companyEmail })),
  });
}
