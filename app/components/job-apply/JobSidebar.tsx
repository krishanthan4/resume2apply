/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { X, Mail, CalendarClock, FileText, Eye } from "lucide-react";
import { Label, Select, Input } from "@/app/components/ui";

export default function JobSidebar({
  formData,
  handleChange,
  templates,
  execTemplates,
  scheduleOption,
  setScheduleOption,
  customTime,
  setCustomTime,
  isSending,
  isPreparingPreview,
  handleSendEmail,
  isCancelling,
  handleCancelEmail,
  isTailoring,
  handleTailorApplication,
  onCvUpload,
  onRemoveCv,
}: any) {
  const router = useRouter();
  const hasAttachedCv = Boolean(formData.cvAttachment?.dataUrl || formData.cvAttachment?.fileName);

  const downloadCv = () => {
    const attachment = formData.cvAttachment;
    if (!attachment?.dataUrl) return;

    const link = document.createElement("a");
    link.href = attachment.dataUrl;
    link.download = attachment.fileName || formData.resumeFileName || "attached-cv.pdf";
    link.click();
  };

  const [isDownloadingCustom, setIsDownloadingCustom] = useState(false);

  // The custom CV is stored as builder settings, not a file, so render the PDF on demand.
  const downloadCustomCv = async () => {
    setIsDownloadingCustom(true);
    try {
      const payload = { ...formData.resumeData.customData };
      // Same summary override that is applied when the CV is emailed
      const summary = execTemplates.find((t: any) => t._id === formData.execSummaryId);
      const summaryText = summary?.detailedSummary || summary?.shortSummary;
      if (summaryText) payload.selectedExecutiveSummaryText = summaryText;

      const response = await fetch("/api/resume/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Generation failed");

      const name = formData.resumeFileName?.trim()
        || `${payload.personalDetails?.name || "Candidate"}__${formData.companyName}__resume`;
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${name.replace(/\.pdf$/i, "").replace(/\s+/g, "_")}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error(error);
      toast.error("Could not download the CV.");
    } finally {
      setIsDownloadingCustom(false);
    }
  };

  const viewCv = () => {
    const attachment = formData.cvAttachment;
    if (!attachment?.dataUrl) return;
    try {
      const arr = attachment.dataUrl.split(",");
      const mime = arr[0].match(/:(.*?);/)?.[1] || attachment.mimeType || "application/pdf";
      const bstr = atob(arr[1] || arr[0]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blob = new Blob([u8arr], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, "_blank");
    } catch {
      downloadCv();
    }
  };

  return (
    <div className="md:w-[240px] w-full shrink-0 flex flex-col gap-3.5">
      <div className=" border border-zinc-200 rounded-xl p-4 flex flex-col gap-3.5">
        <h3 className="text-[12px] font-semibold text-zinc-500 uppercase tracking-[0.06em]">
          Application
        </h3>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <Label className="mb-0">Cover Letter</Label>
            <button
              type="button"
              onClick={handleTailorApplication}
              disabled={isTailoring || !formData.jobDescription || formData.jobDescription.trim().length < 50}
              className="bg-transparent border-none cursor-pointer text-[10px] font-medium text-violet-600 hover:text-violet-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
            </button>
          </div>
          <Select
            value={formData.coverLetterId || ""}
            onChange={(e) => handleChange("coverLetterId", e.target.value)}
          >
            <option value="">— None —</option>
            {templates.map((t: any) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <Label className="mb-0">Executive Summary</Label>
            <button
              type="button"
              onClick={handleTailorApplication}
              disabled={isTailoring || !formData.jobDescription || formData.jobDescription.trim().length < 50}
              className="bg-transparent border-none cursor-pointer text-[10px] font-medium text-violet-600 hover:text-violet-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
            </button>
          </div>
          <Select
            value={formData.execSummaryId || ""}
            onChange={(e) => handleChange("execSummaryId", e.target.value)}
          >
            <option value="">— Default CV —</option>
            {execTemplates.map((t: any) => (
              <option key={t._id} value={t._id}>
                {t.title}
              </option>
            ))}
          </Select>
          {hasAttachedCv ? (
            null
          ) : formData.resumeData?.customData && (
            <div className="mt-2 text-[11px] text-zinc-500 flex justify-between items-center bg-zinc-100 px-2.5 py-1.5 rounded-md">
              <span>Custom CV attached</span>
              <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadCustomCv}
                disabled={isDownloadingCustom}
                className="bg-transparent border-none cursor-pointer text-blue-600 hover:text-blue-700 disabled:opacity-50"
              >
                {isDownloadingCustom ? "Preparing…" : "Download"}
              </button>
              {formData._id && (
                <button
                  type="button"
                  onClick={() => router.push(`/dashboard/resume-design?jobId=${formData._id}`)}
                  className="bg-transparent border-none cursor-pointer text-blue-600 hover:text-blue-700"
                >
                  Edit CV
                </button>
              )}
              <button
                type="button"
                onClick={() => handleChange("resumeData", null)}
                className="bg-transparent border-none cursor-pointer text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                <X size={12} />
              </button>
              </div>
            </div>
          )}
        </div>

        <div>
          <Label>CV attachment</Label>
          <div className="mt-1 flex flex-col gap-2">
            <label className="flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 text-[11px] font-medium text-zinc-600 transition-colors hover:border-zinc-400 hover:bg-zinc-100">
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file) {
                    if (hasAttachedCv) {
                      onRemoveCv?.();
                    }
                    onCvUpload?.(file);
                  }
                  e.target.value = "";
                }}
              />
              {hasAttachedCv ? "Replace attached CV" : "Upload CV file"}
            </label>

            {hasAttachedCv && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5 text-[11px] text-zinc-700">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 font-medium text-emerald-900">
                    <span className="truncate">
                      {formData.cvAttachment?.fileName || formData.resumeFileName || "Attached CV"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {formData.cvAttachment?.dataUrl && (
                      <>
                        <button
                          type="button"
                          onClick={viewCv}
                          className="bg-transparent border-none cursor-pointer text-blue-600 hover:text-blue-700"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={downloadCv}
                          className="bg-transparent border-none cursor-pointer text-blue-600 hover:text-blue-700"
                        >
                          Download
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={onRemoveCv}
                      className="bg-transparent border-none cursor-pointer text-red-500 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div>
          <Label>Resume File Name</Label>
          <Input
            value={formData.resumeFileName || ""}
            onChange={(e) => handleChange("resumeFileName", e.target.value)}
            placeholder="e.g. name__company__resume.pdf"
            className="text-[12px] mt-1"
          />
          <p className="text-[10px] text-zinc-400 mt-1 leading-tight">
            Default: [Your Name]__[Company]__resume.pdf
          </p>
        </div>

        <div>
          <Label>Send option</Label>

          <Select
            value={scheduleOption}
            onChange={(e) => setScheduleOption(e.target.value)}
          >
            <option value="smart">Smart schedule</option>
            <option value="immediate">Send immediately</option>
            <option value="custom">Custom date & time</option>
          </Select>
          {scheduleOption === "custom" && (
            <Input
              type="datetime-local"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              className="mt-2"
            />
          )}
        </div>

        <button
          onClick={handleSendEmail}
          disabled={
            isSending || isPreparingPreview ||
            !formData.companyEmail ||
            (scheduleOption === "custom" && !customTime)
          }
          className="w-full py-2.5 bg-blue-600 text-white border-none rounded-lg text-[13px] font-semibold cursor-pointer flex items-center justify-center gap-1.5 transition-colors disabled:bg-zinc-300 disabled:cursor-not-allowed hover:bg-blue-700"
        >
          {isPreparingPreview ? <Eye size={14} /> : scheduleOption === "immediate" ? <Mail size={14} /> : <CalendarClock size={14} />}
          {isPreparingPreview ? "Preparing preview…" : "Preview email"}
        </button>

        {formData.scheduledEmailDate && (
          <div className="text-[11px] text-amber-600 bg-amber-50 border border-amber-200 rounded-lg py-2 px-2.5 flex flex-col gap-2">
            <span>
              Scheduled: {new Date(formData.scheduledEmailDate).toLocaleString()}
            </span>
            {formData.resendEmailId && (
              <button
                onClick={handleCancelEmail}
                disabled={isCancelling}
                className="text-[11px] text-red-500 bg-red-50 border border-red-200 rounded-md py-[5px] px-2.5 font-semibold cursor-pointer hover:bg-red-100 transition-colors disabled:opacity-50"
              >
                {isCancelling ? "Stopping…" : "Cancel email"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}