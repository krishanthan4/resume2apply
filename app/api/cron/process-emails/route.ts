/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import User from "@/app/models/User";
import { getEmailServiceForUser } from "@/app/utils/emailSending/EmailService";
import { buildApplicationEmail } from "@/app/utils/applicationEmail";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const secret = url.searchParams.get("secret");
    const authorization = request.headers.get("authorization") || "";
    const bearer = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const cronSecret = process.env.CRON_SECRET;

    if (process.env.NODE_ENV === "production") {
      if (!cronSecret) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      if (secret !== cronSecret && bearer !== cronSecret) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const now = new Date();
    const pendingJobs = await Job.find({ scheduleStatus: "pending", scheduledEmailDate: { $lte: now } }).limit(10);
    const results: any[] = [];

    for (const job of pendingJobs) {
      try {
        const user = await User.findById(job.userId);
        if (!user || user.emailConnection?.provider === "none") {
          job.scheduleStatus = "cancelled";
          await job.save();
          results.push({ jobId: job._id, status: "cancelled_user_disconnected" });
          continue;
        }

        const email = await buildApplicationEmail(job, user);
        const emailService = await getEmailServiceForUser(String(job.userId));
        const res = await emailService.sendEmail(job.companyEmail, email.subject, email.html, email.attachments);

        if (res.success) {
          job.scheduleStatus = "sent";
          if (job.status === "willing_to_apply") job.status = "applied";
          await job.save();
          results.push({ jobId: job._id, status: "sent" });
        } else {
          results.push({ jobId: job._id, status: "failed", error: res.error });
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error: unknown) {
        results.push({ jobId: job._id, status: "error", error: error instanceof Error ? error.message : "Unknown error" });
      }
    }

    return NextResponse.json({ success: true, processed: pendingJobs.length, details: results });
  } catch (error: unknown) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 });
  }
}
