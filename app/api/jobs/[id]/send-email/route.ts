import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import { getSession } from "@/app/lib/auth";
import { scheduleApplicationEmail } from "@/app/utils/applicationEmail";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { id } = await context.params;
    const body = await request.json();
    const job = await Job.findOne({ _id: id, userId: session.userId });
    if (!job) return NextResponse.json({ success: false, error: "Job not found or access denied" }, { status: 404 });
    if (!job.companyEmail) return NextResponse.json({ success: false, error: "No company email on job" }, { status: 400 });

    if (body.coverLetterId) job.coverLetterId = body.coverLetterId;
    if (body.resumeFileName) job.resumeFileName = body.resumeFileName;
    if (body.cvAttachment) job.cvAttachment = body.cvAttachment;
    if (typeof body.emailSubject === "string") {
      job.emailSubject = body.emailSubject.replace(/[\r\n]+/g, " ").trim().slice(0, 150);
    }

    const mode = body.sendImmediately ? "now" : body.customScheduleTime ? "custom" : "smart";
    const result = await scheduleApplicationEmail({
      job,
      userId: session.userId,
      mode,
      customTime: body.customScheduleTime,
    });

    const isOAuth = (await (await import("@/app/models/User")).default.findById(session.userId))?.emailConnection?.provider;
    if (!body.sendImmediately && (isOAuth === "gmail" || isOAuth === "outlook")) {
      return NextResponse.json({ success: true, message: "Email queued for scheduled delivery", scheduledTime: result.scheduledTime, data: result.job });
    }

    return NextResponse.json({ success: true, scheduledTime: result.scheduledTime, data: result.job });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
