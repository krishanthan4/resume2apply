import mongoose from "mongoose";
import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import Job from "@/app/models/Job";
import { getSession } from "@/app/lib/auth";
import { sanitizeTemplateConfig } from "@/app/utils/resumeTemplateConfig";
import { defaultResumeConfig } from "@/app/utils/resumeDefaults";

const allowedTopKeys = new Set([
  ...Object.keys(defaultResumeConfig),
  "personalDetails","experiences","projects","skillsData","educations","generalExecutiveSummary",
  "targetCompany","targetPosition","selectedExecutiveSummaryText","_id","createdAt","updatedAt"
]);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, error: "Invalid job id" }, { status: 400 });

    const body = await request.json() as { customData?: unknown; execSummaryId?: unknown };
    if (!body.customData || typeof body.customData !== "object" || Array.isArray(body.customData)) {
      return NextResponse.json({ success: false, error: "customData is required" }, { status: 400 });
    }
    if (JSON.stringify(body.customData).length > 100_000) {
      return NextResponse.json({ success: false, error: "CV payload exceeds 100KB" }, { status: 413 });
    }

    const source = body.customData as Record<string, unknown>;
    const customData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(source)) {
      if (allowedTopKeys.has(key)) customData[key] = value;
    }
    const style = sanitizeTemplateConfig(source);
    Object.assign(customData, style);

    const update: Record<string, unknown> = {
      "resumeData.customData": customData,
      updatedAt: new Date(),
    };
    if (typeof body.execSummaryId === "string") update.execSummaryId = body.execSummaryId;

    const updated = await Job.findOneAndUpdate(
      { _id: id, userId: session.userId },
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!updated) return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to save CV" }, { status: 400 });
  }
}
