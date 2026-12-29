import mongoose from "mongoose";

const ContactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: { type: String },
  linkedinUrl: { type: String },
  email: { type: String },
});

const JobSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    companyName: { type: String, required: true },
    companyEmail: { type: String },
    appliedJobPosition: { type: String, required: true },
    emailSubject: { type: String, maxlength: 150 },
    status: {
      type: String,
      enum: ["willing_to_apply", "applied", "in_progress", "rejected"],
      default: "willing_to_apply",
    },
    appliedDate: { type: Date },
    jobPostedDate: { type: Date },
    jobDescription: { type: String },
    companyDetails: { type: String },
    contacts: [ContactSchema],
    resumeData: {
      templateName: { type: String }, // e.g. "executive summary template + resume template name"
      customData: { type: mongoose.Schema.Types.Mixed }, // Differences in data (project priority, skills, summary)
    },
    coverLetterId: { type: mongoose.Schema.Types.ObjectId, ref: "CoverLetterTemplate" },
    execSummaryId: { type: String },
    tailoredExecutiveSummary: { type: String },
    tailoredCoverLetter: { type: String },
    aiTailoringId: { type: mongoose.Schema.Types.ObjectId, ref: "ApplicationTailoring" },
    resumeFileName: { type: String },
    cvAttachment: {
      fileName: { type: String },
      mimeType: { type: String },
      dataUrl: { type: String },
    },
    scheduledEmailDate: { type: Date }, // For tracking scheduled times

    scheduleStatus: { type: String, enum: ["pending", "sent", "cancelled"] },
    resendEmailId: { type: String }, // Stores the Resend API ID for cancellation
    approvalStatus: { type: String, enum: ["pending", "approved"], index: true },
    automation: {
      source: String,
      confidence: Number,
      matchScore: Number,
      matchNotes: String,
      missingRequirements: [String],
      location: String,
      deadline: Date,
      applyUrl: String,
      alternativeEmails: [String],
      emailSource: { type: String, enum: ["text", "image"] },
      subjectOverride: String,
      dedupeKey: String,
      inputHash: { type: String, index: true },
      model: String,
      approvedAt: Date,
      execSummaryName: String,
      coverLetterName: String,
      projectNames: [String],
      resumeTemplateId: { type: String },
      resumeTemplateName: { type: String },
      generated: {
        resumeTemplate: { type: Boolean, default: false },
        execSummary: { type: Boolean, default: false },
        coverLetter: { type: Boolean, default: false },
      },
      warnings: [String],
    },
  },
  {
    timestamps: true,
  }
);

JobSchema.index(
  { userId: 1, "automation.dedupeKey": 1 },
  { unique: true, partialFilterExpression: { "automation.dedupeKey": { $type: "string" } } }
);

export default mongoose.models.Job || mongoose.model("Job", JobSchema);
