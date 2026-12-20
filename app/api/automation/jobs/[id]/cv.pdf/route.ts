import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import { requireAutomation } from "@/app/lib/automationAuth";
import { renderResumePdf } from "@/app/utils/renderResumePdf";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAutomation(request);
  if (!auth.ok) return NextResponse.json({ status: auth.statusName }, { status: auth.status });
  await dbConnect();
  const { id } = await context.params;
  const job = await Job.findOne({ _id: id, userId: auth.identity.userId });
  if (!job) return NextResponse.json({ status: "not_found" }, { status: 404 });
  const pdf = await renderResumePdf(job.resumeData?.customData || {}, job.resumeData?.customData?.type || "detailed", true);
  return new NextResponse(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${id}.pdf"` } });
}
