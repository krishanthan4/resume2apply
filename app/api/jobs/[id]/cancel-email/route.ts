import { NextResponse } from "next/server";
import { Resend } from "resend";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import { getSession } from "@/app/lib/auth";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { id } = await context.params;
    const job = await Job.findOne({ _id: id, userId: session.userId });
    if (!job) return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });

    if (job.resendEmailId) {
      try {
        await resend.emails.cancel(job.resendEmailId);
      } catch (error) {
        console.log("Error cancelling via Resend SDK", error instanceof Error ? error.message : error);
      }
    }

    job.scheduledEmailDate = undefined;
    job.resendEmailId = undefined;
    await job.save();

    return NextResponse.json({ success: true, data: job });
  } catch (error: unknown) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 });
  }
}
