import mongoose from "mongoose";
import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import User from "@/app/models/User";
import { getSession } from "@/app/lib/auth";
import { buildApplicationEmail, computeSmartSlot } from "@/app/utils/applicationEmail";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, error: "Invalid job id" }, { status: 400 });

    const [job, user, body] = await Promise.all([
      Job.findOne({ _id: id, userId: session.userId }),
      User.findById(session.userId),
      request.json(),
    ]);
    if (!job) return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    if (!user) return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    if (!body.companyEmail) return NextResponse.json({ success: false, error: "No recipient email on job" }, { status: 400 });

    const previewJob = {
      ...job.toObject(),
      companyName: String(body.companyName ?? job.companyName),
      appliedJobPosition: String(body.appliedJobPosition ?? job.appliedJobPosition),
      companyEmail: String(body.companyEmail),
      emailSubject: typeof body.emailSubject === "string" ? body.emailSubject : job.emailSubject,
      coverLetterId: body.coverLetterId ?? job.coverLetterId ?? "",
      resumeFileName: String(body.resumeFileName || ""),
      cvAttachment: body.cvAttachment || undefined,
      resumeData: body.resumeData && typeof body.resumeData === "object"
        ? body.resumeData
        : job.resumeData,
    };
    const email = await buildApplicationEmail(previewJob, user);
    const scheduleOption = body.scheduleOption === "immediate" ? "immediate" : body.scheduleOption === "custom" ? "custom" : "smart";
    const scheduledTime = scheduleOption === "immediate"
      ? null
      : scheduleOption === "custom"
        ? new Date(body.customTime)
        : computeSmartSlot(new Date(), process.env.APPLY_TIMEZONE || "Asia/Colombo");
    if (scheduledTime && isNaN(scheduledTime.getTime())) {
      return NextResponse.json({ success: false, error: "Invalid custom schedule time" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: {
        from: user.emailConnection?.email || user.email,
        to: previewJob.companyEmail,
        subject: email.subject,
        html: email.html,
        attachments: email.attachments.map((attachment) => ({
          filename: attachment.filename,
          contentType: attachment.contentType || "application/pdf",
          content: attachment.content,
        })),
        scheduleOption,
        scheduledTime,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Could not prepare email preview";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}