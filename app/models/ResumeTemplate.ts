import mongoose from "mongoose";

const ResumeTemplateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    nameKey: { type: String, required: true },
    description: { type: String, maxlength: 300, default: "" },
    keywords: { type: [String], default: [] },
    isDefault: { type: Boolean, default: false },
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
    roleKey: { type: String, default: undefined },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
    execSummaryId: { type: mongoose.Schema.Types.ObjectId, ref: "ExecutiveSummaryTemplate", default: null },
    coverLetterId: { type: mongoose.Schema.Types.ObjectId, ref: "CoverLetterTemplate", default: null },
  },
  { timestamps: true }
);

ResumeTemplateSchema.index({ userId: 1, nameKey: 1 }, { unique: true });
ResumeTemplateSchema.index({ userId: 1, isDefault: 1 });
ResumeTemplateSchema.index(
  { userId: 1, roleKey: 1 },
  { unique: true, partialFilterExpression: { source: "ai", roleKey: { $type: "string" } } }
);

export default mongoose.models.ResumeTemplate || mongoose.model("ResumeTemplate", ResumeTemplateSchema);
