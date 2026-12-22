import mongoose from "mongoose";

const ExecutiveSummaryTemplateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    shortSummary: { type: String }, // The actual summary paragraph
    detailedSummary: { type: String, required: true }, // The actual summary paragraph
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
    roleKey: { type: String, default: undefined },
  },
  {
    timestamps: true,
  }
);

ExecutiveSummaryTemplateSchema.index(
  { userId: 1, roleKey: 1 },
  { unique: true, partialFilterExpression: { source: "ai", roleKey: { $type: "string" } } }
);

export default mongoose.models.ExecutiveSummaryTemplate || mongoose.model("ExecutiveSummaryTemplate", ExecutiveSummaryTemplateSchema);
