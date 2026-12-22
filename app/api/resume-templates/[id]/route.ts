import mongoose from "mongoose";
import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import ResumeTemplate from "@/app/models/ResumeTemplate";
import ExecutiveSummaryTemplate from "@/app/models/ExecutiveSummaryTemplate";
import CoverLetterTemplate from "@/app/models/CoverLetterTemplate";
import { getSession } from "@/app/lib/auth";
import { sanitizeTemplateConfig } from "@/app/utils/resumeTemplateConfig";

const normalizeName = (name: string) => name.toLowerCase().trim().replace(/\s+/g, " ");

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, error: "Invalid template id" }, { status: 400 });
    const template = await ResumeTemplate.findOne({ _id: id, userId: session.userId });
    if (!template) return NextResponse.json({ success: false, error: "Template not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: template });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to load template" }, { status: 500 });
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, error: "Invalid template id" }, { status: 400 });
    const body = await request.json() as Record<string, unknown>;
    const set: Record<string, unknown> = {};

    if (typeof body.name === "string") {
      const name = body.name.trim();
      if (!name || name.length > 80) return NextResponse.json({ success: false, error: "Name is required and must be at most 80 characters" }, { status: 400 });
      const duplicate = await ResumeTemplate.findOne({ userId: session.userId, nameKey: normalizeName(name), _id: { $ne: id } });
      if (duplicate) return NextResponse.json({ success: false, error: "A template with this name already exists" }, { status: 409 });
      set.name = name;
      set.nameKey = normalizeName(name);
    }
    if (typeof body.description === "string") set.description = body.description.slice(0, 300);
    if (Array.isArray(body.keywords)) {
      set.keywords = body.keywords.filter((item): item is string => typeof item === "string").map((item) => item.trim().toLowerCase()).filter(Boolean).slice(0, 20).map((item) => item.slice(0, 40));
    }
    if (body.config !== undefined) set.config = sanitizeTemplateConfig(body.config);

    if (typeof body.execSummaryId === "string") {
      if (!mongoose.isValidObjectId(body.execSummaryId)) return NextResponse.json({ success: false, error: "Invalid executive summary id" }, { status: 400 });
      const found = await ExecutiveSummaryTemplate.findOne({ _id: body.execSummaryId, userId: session.userId });
      if (!found) return NextResponse.json({ success: false, error: "Executive summary not found" }, { status: 404 });
      set.execSummaryId = found._id;
    }
    if (typeof body.coverLetterId === "string") {
      if (!mongoose.isValidObjectId(body.coverLetterId)) return NextResponse.json({ success: false, error: "Invalid cover letter id" }, { status: 400 });
      const found = await CoverLetterTemplate.findOne({ _id: body.coverLetterId, userId: session.userId });
      if (!found) return NextResponse.json({ success: false, error: "Cover letter not found" }, { status: 404 });
      set.coverLetterId = found._id;
    }

    if (body.isDefault === true) await ResumeTemplate.updateMany({ userId: session.userId, isDefault: true }, { $set: { isDefault: false } });
    if (typeof body.isDefault === "boolean") set.isDefault = body.isDefault;

    const template = await ResumeTemplate.findOneAndUpdate({ _id: id, userId: session.userId }, { $set: set }, { new: true, runValidators: true });
    if (!template) return NextResponse.json({ success: false, error: "Template not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: template });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to update template" }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    await dbConnect();
    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ success: false, error: "Invalid template id" }, { status: 400 });
    const deleted = await ResumeTemplate.findOneAndDelete({ _id: id, userId: session.userId });
    if (!deleted) return NextResponse.json({ success: false, error: "Template not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: {} });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Failed to delete template" }, { status: 500 });
  }
}
