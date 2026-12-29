/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
"use client";

import React, { useState, useEffect } from "react";
import { X, Save, Trash2, Paperclip, Eye, Send } from "lucide-react";
import { toast } from "sonner";
import JobMainInfo from "./JobMainInfo";
import JobSidebar from "./JobSidebar";
import { Button, ConfirmationModal } from "../ui";
import { useRouter } from "next/navigation";

interface JobDetailModalProps {
  job: any;
  onClose: () => void;
  onUpdate: (updatedJob: any) => void;
}

export default function JobDetailModal({ job, onClose, onUpdate }: JobDetailModalProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({ ...job });
  const [isSaving, setIsSaving] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [execTemplates, setExecTemplates] = useState<any[]>([]);
  const [scheduleOption, setScheduleOption] = useState<"smart" | "immediate" | "custom">("smart");
  const [customTime, setCustomTime] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isPreparingPreview, setIsPreparingPreview] = useState(false);
  const [emailPreview, setEmailPreview] = useState<any>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isFetchingContacts, setIsFetchingContacts] = useState(false);
  const [isTailoring, setIsTailoring] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userConnection, setUserConnection] = useState<any>(null);

  useEffect(() => { setFormData({ ...job }); }, [job]);

  useEffect(() => {
    const f = async () => {
      try {
        const [r1, r2, r3] = await Promise.all([
          fetch("/api/cover-letters"),
          fetch("/api/templates/exec-summary"),
          fetch("/api/user/me")
        ]);
        const [j1, j2, j3] = await Promise.all([r1.json(), r2.json(), r3.json()]);
        if (j1.success) setTemplates(j1.data);
        if (j2.success) setExecTemplates(j2.data);
        if (j3.success) setUserConnection(j3.user.emailConnection);
      } catch (e) { console.error(e); }
    };
    f();
  }, []);

  const handleChange = (field: string, value: any) =>
    setFormData((prev: any) => ({ ...prev, [field]: value }));

  const handleContactChange = (index: number, field: string, value: string) => {
    const newContacts = [...(formData.contacts || [])];
    newContacts[index] = { ...newContacts[index], [field]: value };
    handleChange("contacts", newContacts);
  };

  const addContact = () =>
    handleChange("contacts", [...(formData.contacts || []), { name: "", role: "", email: "", linkedinUrl: "" }]);

  const removeContact = (index: number) => {
    const newContacts = [...(formData.contacts || [])];
    newContacts.splice(index, 1);
    handleChange("contacts", newContacts);
  };

  const handleCvUpload = async (file: File | null) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setFormData((prev: any) => ({
        ...prev,
        cvAttachment: {
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          dataUrl,
        },
        resumeFileName: file.name,
        resumeData: prev.resumeData
          ? { ...prev.resumeData, customData: null }
          : null,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveCv = () => {
    setFormData((prev: any) => ({
      ...prev,
      cvAttachment: null,
      resumeFileName: "",
      resumeData: prev.resumeData ? { ...prev.resumeData, customData: null } : null,
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        ...formData,
        cvAttachment: formData.cvAttachment || null,
        resumeData: formData.resumeData || null,
      };

      const res = await fetch(`/api/jobs/${job._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) { onUpdate(json.data); onClose(); }
    } catch (e) { console.error(e); }
    finally { setIsSaving(false); }
  };

  const handlePreviewEmail = async () => {
    if (!userConnection?.provider || userConnection.provider === 'none') {
      toast.error("Please connect your Gmail or Outlook account in Settings before sending emails.");
      router.push("/dashboard/settings");
      return;
    }

    setIsPreparingPreview(true);
    try {
      const res = await fetch(`/api/jobs/${job._id}/preview-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          scheduleOption,
          customTime: scheduleOption === "custom" ? customTime : null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Could not prepare email preview");
      setEmailPreview(json.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not prepare email preview.");
    } finally {
      setIsPreparingPreview(false);
    }
  };

  const handleSendEmail = async () => {
    if (!emailPreview) return;
    const emailSubject = String(emailPreview.subject || "").replace(/[\r\n]+/g, " ").trim().slice(0, 150);
    if (!emailSubject) {
      toast.error("Add a subject before sending this email.");
      return;
    }
    setIsSending(true);
    try {
      const saveRes = await fetch(`/api/jobs/${job._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, emailSubject }),
      });
      const saveJson = await saveRes.json();
      if (!saveRes.ok || !saveJson.success) throw new Error(saveJson.error || "Could not save application changes");

      const res = await fetch(`/api/jobs/${job._id}/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sendImmediately: scheduleOption === "immediate",
          customScheduleTime: scheduleOption === "custom" ? customTime : null,
          coverLetterId: formData.coverLetterId,
          resumeFileName: formData.resumeFileName,
          cvAttachment: formData.cvAttachment,
          emailSubject,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Email action failed");
      if (json.success) {
        toast.success(scheduleOption === "immediate" ? "Email sent!" : `Scheduled for ${new Date(json.scheduledTime).toLocaleString()}`);
        onUpdate(json.data);
        setEmailPreview(null);
        onClose();
      }
    } catch (error) { toast.error(error instanceof Error ? error.message : "Something went wrong"); }
    finally { setIsSending(false); }
  };

  const openEmailAttachment = (attachment: { contentType?: string; content: string }) => {
    try {
      const binary = atob(attachment.content.replace(/\s/g, ""));
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const blob = new Blob([bytes], { type: attachment.contentType || "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      toast.error("Could not preview this attachment. Try downloading it instead.");
    }
  };

  const handleCancelEmail = async () => {
    if (!formData.resendEmailId) return;
    setIsCancelling(true);
    try {
      const res = await fetch(`/api/jobs/${job._id}/cancel-email`, { method: "POST" });
      const json = await res.json();
      if (json.success) { toast.success("Email cancelled."); onUpdate(json.data); }
      else toast.error("Error: " + json.error);
    } catch { toast.error("Something went wrong"); }
    finally { setIsCancelling(false); }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/jobs/${job._id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        toast.success("Job application deleted.");
        onUpdate(null);
        onClose();
      } else {
        toast.error("Error: " + json.error);
      }
    } catch (e) {
      toast.error("Something went wrong");
    }
  }

  const handleTailorApplication = async () => {
    if (!formData.jobDescription || formData.jobDescription.trim().length < 50) {
      toast.error("Add a detailed job description before tailoring.");
      return;
    }

    setIsTailoring(true);
    try {
      const res = await fetch("/api/application-tailoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription: formData.jobDescription,
          jobId: job._id,
        }),
      });

      const json = await res.json();
      if (!json.success) {
        toast.error(json.error || "AI tailoring failed.");
        return;
      }

      toast.success("AI-tailored summary and cover letter saved.");
      setFormData((prev: any) => ({
        ...prev,
        tailoredExecutiveSummary: json.data.generatedExecutiveSummary,
        tailoredCoverLetter: json.data.generatedCoverLetter,
        aiTailoringId: json.data.tailoringId,
      }));
    } catch (error) {
      toast.error("Something went wrong while tailoring your application.");
      console.error(error);
    } finally {
      setIsTailoring(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white border-l border-zinc-200 flex flex-col w-full md:max-w-[780px] sm:max-w-[600px] h-full shadow-[-8px_0_40px_rgba(0,0,0,0.10)] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-3 border-b border-zinc-200 flex justify-between items-center shrink-0">
          <div className="flex flex-col sm:flex-row sm:gap-5 pr-2">
            <h2 className="text-lg font-bold text-zinc-900 tracking-tight leading-tight line-clamp-2">
              {formData.appliedJobPosition}
            </h2>
            <p className="text-[13px] text-zinc-500 mt-[3px] truncate">
              {formData.companyName}{formData.companyEmail ? ` · ${formData.companyEmail}` : ""}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 shrink-0 flex items-center justify-center bg-zinc-100 border border-zinc-200 rounded-lg cursor-pointer text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        {formData.automation && (
          <div className="mx-6 mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <div className="font-semibold mb-1">Telegram automation</div>
            <div className="grid gap-1">
              <div>Source: {formData.automation.source || "telegram"}</div>
              {formData.automation.matchScore !== undefined && <div>Match score: {formData.automation.matchScore}/100</div>}
              {formData.automation.matchNotes && <div>Notes: {formData.automation.matchNotes}</div>}
              {formData.automation.missingRequirements?.length > 0 && <div>Missing requirements: {formData.automation.missingRequirements.join(", ")}</div>}
              {formData.automation.deadline && <div>Deadline: {new Date(formData.automation.deadline).toLocaleDateString()}</div>}
              {formData.automation.applyUrl && <a className="text-blue-700 underline" href={formData.automation.applyUrl} target="_blank" rel="noreferrer">Apply link</a>}
              {formData.automation.resumeTemplateName && <div>Template: {formData.automation.resumeTemplateName}</div>}
              {formData.automation.generated?.resumeTemplate && <div>AI-generated resume template</div>}
              {formData.automation.generated?.execSummary && <div>AI-generated executive summary</div>}
              {formData.automation.generated?.coverLetter && <div>AI-generated cover letter</div>}
              {formData.automation.warnings?.length > 0 && <div>Warnings: {formData.automation.warnings.join("; ")}</div>}
            </div>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5 flex flex-col gap-0">
          <div className="flex flex-col md:flex-row gap-5">

            {/* Left: Main info */}
            <JobMainInfo
              formData={formData}
              handleChange={handleChange}
              isFetchingContacts={isFetchingContacts}
              setIsFetchingContacts={setIsFetchingContacts}
            />

            {/* Right: Application actions */}
            <JobSidebar
              formData={formData}
              handleChange={handleChange}
              templates={templates}
              execTemplates={execTemplates}
              scheduleOption={scheduleOption}
              setScheduleOption={setScheduleOption}
              customTime={customTime}
              setCustomTime={setCustomTime}
              isSending={isSending}
              handleSendEmail={handlePreviewEmail}
              isPreparingPreview={isPreparingPreview}
              isCancelling={isCancelling}
              handleCancelEmail={handleCancelEmail}
              isTailoring={isTailoring}
              handleTailorApplication={handleTailorApplication}
              onCvUpload={handleCvUpload}
              onRemoveCv={handleRemoveCv}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-[14px] border-t border-zinc-200 flex justify-between items-center shrink-0 bg-white">
          <Button 
            variant="danger"
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center gap-1.5 text-[13px] font-medium py-2 px-3 pl-2.5 transition-colors"
          >
            <Trash2 size={14} />
            Delete
          </Button>
          <div className="flex gap-2.5">
            <Button variant="secondary"
              onClick={onClose}
              className="text-[13px] font-medium text-zinc-500 bg-transparent border-none cursor-pointer py-2 px-4 hover:text-zinc-700 transition-colors"
            >
              Cancel
            </Button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-1.5 py-2 px-[18px] bg-zinc-900 text-white border-none rounded-lg text-[13px] font-semibold cursor-pointer disabled:bg-zinc-300 disabled:cursor-not-allowed hover:bg-zinc-800 transition-colors"
            >
              <Save size={14} />
              {isSaving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>
      
      <ConfirmationModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Job Application"
        message="Are you sure you want to delete this job application? This action cannot be undone."
        confirmText="Delete Application"
        isDestructive={true}
      />

      {emailPreview && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 sm:p-6" onClick={(event) => event.target === event.currentTarget && setEmailPreview(null)}>
          <section className="flex max-h-[94vh] w-full max-w-[860px] flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
              <div>
                <h2 className="text-[15px] font-semibold text-zinc-900">Review email</h2>
                <p className="mt-0.5 text-xs text-zinc-500">Check the message and attachment before it leaves your account.</p>
              </div>
              <button type="button" onClick={() => setEmailPreview(null)} aria-label="Close email preview" className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900">
                <X size={18} />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto bg-zinc-50 p-4 sm:p-6">
              <div className="mx-auto max-w-[720px] overflow-hidden rounded-lg border border-zinc-200 bg-white">
                <div className="border-b border-zinc-100 px-5 py-4 text-[13px]">
                  <div className="grid grid-cols-[64px_1fr] gap-x-3 gap-y-2">
                    <span className="text-zinc-400">From</span><span className="break-all text-zinc-700">{emailPreview.from}</span>
                    <span className="text-zinc-400">To</span><span className="break-all text-zinc-700">{emailPreview.to}</span>
                    <label htmlFor="email-subject" className="text-zinc-400">Subject</label>
                    <input
                      id="email-subject"
                      value={emailPreview.subject}
                      maxLength={150}
                      onChange={(event) => {
                        setEmailPreview((preview: any) => ({ ...preview, subject: event.target.value }));
                        handleChange("emailSubject", event.target.value);
                      }}
                      className="min-w-0 border-b border-zinc-300 bg-transparent font-medium text-zinc-900 outline-none focus:border-blue-500"
                    />
                    {emailPreview.scheduledTime && <><span className="text-zinc-400">Send</span><span className="text-zinc-700">{new Date(emailPreview.scheduledTime).toLocaleString()}</span></>}
                  </div>
                </div>
                <iframe title="Email body preview" sandbox="" srcDoc={emailPreview.html} className="min-h-[250px] w-full border-0 bg-white px-5 py-4" />
                <div className="border-t border-zinc-100 px-5 py-3">
                  <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase text-zinc-500"><Paperclip size={13} /> Attachments</h3>
                  {emailPreview.attachments.length ? (
                    <div className="flex flex-wrap gap-2">
                      {emailPreview.attachments.map((attachment: any) => {
                        const href = `data:${attachment.contentType};base64,${attachment.content}`;
                        return (
                          <div key={attachment.filename} className="flex min-w-0 items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs">
                            <Paperclip size={14} className="shrink-0 text-zinc-500" />
                            <span className="max-w-[220px] truncate font-medium text-zinc-700">{attachment.filename}</span>
                            <button type="button" onClick={() => openEmailAttachment(attachment)} aria-label={`Preview ${attachment.filename}`} title="Open attachment" className="ml-1 text-blue-600 hover:text-blue-800"><Eye size={14} /></button>
                            <a href={href} download={attachment.filename} aria-label={`Download ${attachment.filename}`} title="Download attachment" className="text-blue-600 hover:text-blue-800"><Save size={14} /></a>
                          </div>
                        );
                      })}
                    </div>
                  ) : <p className="text-xs text-red-600">No CV attachment will be sent.</p>}
                </div>
              </div>
            </div>
            <footer className="flex flex-col-reverse gap-2 border-t border-zinc-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <button type="button" onClick={() => setEmailPreview(null)} className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">Back to edit</button>
              <Button onClick={handleSendEmail} disabled={isSending || !emailPreview.attachments.length} className="flex items-center justify-center gap-2">
                <Send size={14} />
                {isSending ? "Processing…" : scheduleOption === "immediate" ? "Confirm and send" : "Confirm and schedule"}
              </Button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
