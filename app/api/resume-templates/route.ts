import mongoose from "mongoose";
import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import ResumeTemplate from "@/app/models/ResumeTemplate";
import ExecutiveSummaryTemplate from "@/app/models/ExecutiveSummaryTemplate";
import CoverLetterTemplate from "@/app/models/CoverLetterTemplate";
import { getSession } from "@/app/lib/auth";
import { sanitizeTemplateConfig } from "@/app/utils/resumeTemplateConfig";
import { defaultResumeConfig } from "@/app/utils/resumeDefaults";

const normalizeName = (name: string) => name.toLowerCase().trim().replace(/\s+/g, " ");

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    await dbConnect();
    let templates = await ResumeTemplate.find({ userId: session.userId }).sort({ isDefault: -1, updatedAt: -1 });
    if (templates.length === 0) {
      templates = [await ResumeTemplate.create({
        userId: session.userId,
        name: "General",
        nameKey: "general",
        description: "General-purpose resume layout",
        keywords: ["general"],
        isDefault: true,
        source: "manual",
        config: sanitizeTemplateConfig(defaultResumeConfig),
      })];
    }
    return NextResponse.json({ success: true, data: templates });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to load templates" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const body = await request.json() as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 80) return NextResponse.json({ success: false, error: "Name is required and must be at most 80 characters" }, { status: 400 });
    const count = await ResumeTemplate.countDocuments({ userId: session.userId });
    if (count >= 30) return NextResponse.json({ success: false, error: "Template limit reached (30)" }, { status: 409 });

    const existing = await ResumeTemplate.findOne({ userId: session.userId, nameKey: normalizeName(name) });
    if (existing) return NextResponse.json({ success: false, error: "A template with this name already exists" }, { status: 409 });

    const description = typeof body.description === "string" ? body.description.slice(0, 300) : "";
    const keywords = Array.isArray(body.keywords)
      ? body.keywords.filter((item): item is string => typeof item === "string").map((item) => item.trim().toLowerCase()).filter(Boolean).slice(0, 20).map((item) => item.slice(0, 40))
      : [];

    let execSummaryId = null;
    let coverLetterId = null;
    if (typeof body.execSummaryId === "string" && mongoose.isValidObjectId(body.execSummaryId)) {
      const found = await ExecutiveSummaryTemplate.findOne({ _id: body.execSummaryId, userId: session.userId });
      execSummaryId = found?._id || null;
    }
    if (typeof body.coverLetterId === "string" && mongoose.isValidObjectId(body.coverLetterId)) {
      const found = await CoverLetterTemplate.findOne({ _id: body.coverLetterId, userId: session.userId });
      coverLetterId = found?._id || null;
    }

    if (body.isDefault === true) await ResumeTemplate.updateMany({ userId: session.userId, isDefault: true }, { $set: { isDefault: false } });
    const template = await ResumeTemplate.create({
      userId: session.userId,
      name,
      nameKey: normalizeName(name),
      description,
      keywords,
      isDefault: body.isDefault === true,
      source: body.source === "ai" ? "ai" : "manual",
      roleKey: typeof body.roleKey === "string" ? body.roleKey : undefined,
      config: sanitizeTemplateConfig(body.config),
      execSummaryId,
      coverLetterId,
    });
    return NextResponse.json({ success: true, data: template }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("E11000")) return NextResponse.json({ success: false, error: "A template with this name already exists" }, { status: 409 });
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to create template" }, { status: 400 });
  }
}
