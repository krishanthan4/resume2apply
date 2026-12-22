import mongoose from "mongoose";

const CoverLetterTemplateSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    subject: { type: String, required: true },
    body: { type: String, required: true }, // Store markdown or text with variables like {{company}}
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
    roleKey: { type: String, default: undefined },
  },
  {
    timestamps: true,
  }
);

CoverLetterTemplateSchema.index(
  { userId: 1, roleKey: 1 },
  { unique: true, partialFilterExpression: { source: "ai", roleKey: { $type: "string" } } }
);

export default mongoose.models.CoverLetterTemplate || mongoose.model("CoverLetterTemplate", CoverLetterTemplateSchema);
