import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import { requireAutomation } from "@/app/lib/automationAuth";
import { scheduleApplicationEmail, ApplicationEmailError } from "@/app/utils/applicationEmail";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAutomation(request);
  if (!auth.ok) return NextResponse.json({ status: auth.statusName }, { status: auth.status });
  await dbConnect();
  const { id } = await context.params;
  const body = await request.json();
  const action = body.action;
  if (!["approve", "send_now", "reject"].includes(action)) return NextResponse.json({ status: "bad_request" }, { status: 400 });

  const job = await Job.findOne({ _id: id, userId: auth.identity.userId });
  if (!job) return NextResponse.json({ status: "not_found" }, { status: 404 });

  if (action === "reject") {
    if (job.approvalStatus !== "pending") return NextResponse.json({ status: "already_decided" }, { status: 409 });
    await Job.deleteOne({ _id: id, userId: auth.identity.userId, approvalStatus: "pending" });
    return NextResponse.json({ status: "rejected", text: "Draft skipped and removed." });
  }

  if (!job.companyEmail) return NextResponse.json({ status: "missing_email" }, { status: 409 });
  const approved = await Job.findOneAndUpdate(
    { _id: id, userId: auth.identity.userId, approvalStatus: "pending" },
    { $set: { approvalStatus: "approved", "automation.approvedAt": new Date() } },
    { new: true }
  );
  if (!approved) {
    const current = await Job.findOne({ _id: id, userId: auth.identity.userId });
    return NextResponse.json({ status: "already_decided", approvalStatus: current?.approvalStatus || null }, { status: 409 });
  }

  try {
    const result = await scheduleApplicationEmail({ job: approved, userId: auth.identity.userId, mode: action === "send_now" ? "now" : "smart" });
    const sent = action === "send_now";
    return NextResponse.json({ status: sent ? "sent" : "scheduled", scheduledTime: result.scheduledTime, to: approved.companyEmail, text: sent ? `Sent CV to ${approved.companyEmail}.` : `Scheduled CV for ${approved.companyEmail}.` });
  } catch (error) {
    await Job.updateOne({ _id: id, userId: auth.identity.userId }, { $set: { approvalStatus: "pending" }, $unset: { "automation.approvedAt": 1 } });
    const message = error instanceof ApplicationEmailError || error instanceof Error ? error.message : "Scheduling failed";
    return NextResponse.json({ status: "send_failed", error: message }, { status: 502 });
  }
}
