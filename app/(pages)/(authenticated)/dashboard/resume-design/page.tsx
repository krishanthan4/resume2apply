/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useJobBoardStore } from "@/app/store/useJobBoardStore";
import ControlSide from "@/app/components/resume-design/ControlsSide";
import PDFView from "@/app/components/resume-design/PDFView";
import ExecutiveSummaryModel from "@/app/components/resume-design/ExecutiveSummaryModel";
import { withoutTrailingSpace } from "@/app/components/resume-template/getEditorLines";
import { defaultResumeConfig } from "@/app/utils/resumeDefaults";
import { applyTemplateConfig } from "@/app/utils/resumeTemplateConfig";

export default function CustomResumeBuilderPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-zinc-500">Loading resume builder…</div>}>
      <ResumeBuilder />
    </Suspense>
  );
}

function ResumeBuilder() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = searchParams.get("jobId");
  const [activeTab, setActiveTab] = useState("overview");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [resumeData, setResumeData] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [execTemplates, setExecTemplates] = useState<any[]>([]);
  const [showExecSummaryModal, setShowExecSummaryModal] = useState(false);
  const [tempExecSummary, setTempExecSummary] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [config, setConfig] = useState<any>({ ...defaultResumeConfig });

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/api/resumeContent');
        const data = await response.json();
        if (data.success) {
          setExecTemplates(data.execTemplates || []);
          if (jobId) {
            const jobResponse = await fetch(`/api/jobs/${jobId}`);
            const jobData = await jobResponse.json();
            if (!jobData.success) throw new Error(jobData.error || "Job not found");
            const customData = jobData.data?.resumeData?.customData;
            if (!customData || typeof customData !== "object") throw new Error("This job does not have a custom CV");
            const baseResume = { ...data.resumeData };
            for (const key of ["personalDetails","experiences","projects","skillsData","educations","generalExecutiveSummary"] as const) {
              if (customData[key] !== undefined) baseResume[key] = customData[key];
            }
            setResumeData(baseResume);
            setConfig((prev: Record<string, unknown>) => ({
              ...prev,
              ...Object.fromEntries(Object.entries(customData).filter(([key]) => key in prev)),
              selectedExecutiveSummaryText: customData.selectedExecutiveSummaryText || "",
              targetCompany: jobData.data.companyName || customData.targetCompany || "",
              targetPosition: jobData.data.appliedJobPosition || customData.targetPosition || "",
            }));
            return;
          }
          setResumeData(data.resumeData);
          const templateResponse = await fetch("/api/resume-templates");
          const templateData = await templateResponse.json();
          const defaultTemplate = (templateData.data || []).find((template: { isDefault?: boolean }) => template.isDefault);
          if (defaultTemplate) {
            const applied = applyTemplateConfig(defaultTemplate, data.resumeData || {}, defaultResumeConfig);
            setConfig(applied.config);
            setResumeData(applied.resumeData);
          }
          if (data.resumeData?.personalDetails?.jobTitle) {
            setConfig((prev: Record<string, unknown>) => ({
              ...prev,
              jobTitle: data.resumeData.personalDetails.jobTitle,
            }));
          }
          if (data.resumeData?.education?.enableDate !== undefined) {
            setConfig((prev: Record<string, unknown>) => ({
              ...prev,
              showGraduationDate: data.resumeData.education.enableDate,
            }));
          }
          if (data.resumeData?.generalExecutiveSummary?._id) {
            setConfig((prev: Record<string, unknown>) => ({
              ...prev,
              execTemplateId: prev.execTemplateId || data.resumeData.generalExecutiveSummary._id,
            }));
          }
        }
      } catch (error) {
        console.error("Failed to load builder data:", error);
      }
    }
    loadData();
  }, [jobId]);

  const refreshTemplates = async () => {
    try {
      const response = await fetch('/api/resumeContent');
      const data = await response.json();
      if (data.success) {
        setExecTemplates(data.execTemplates || []);
      }
    } catch (error) {
      console.error("Failed to refresh templates:", error);
    }
  };

  const latestRequest = useRef(0);

  const generatePreview = async () => {
    if (!resumeData) return;
    setIsGenerating(true);
    const request = ++latestRequest.current;
    try {
      let currentExecTemplateText = undefined;
      if (config.execTemplateId) {
        const t = execTemplates.find(x => x._id === config.execTemplateId);
        if (t) {
          currentExecTemplateText = config.type.includes("single") ? (t.shortSummary || t.content) : (t.detailedSummary || t.content);
        }
      }

      const mergedData = {
        ...resumeData,
        ...config,
        selectedExecutiveSummaryText: currentExecTemplateText || config.selectedExecutiveSummaryText
      };
      const payload = {
        ...mergedData,
        lineSpaces: withoutTrailingSpace(mergedData),
      };

      const response = await fetch("/api/resume/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Generation failed");

      const blob = await response.blob();
      if (request !== latestRequest.current) return; // a newer edit superseded this one
      const url = URL.createObjectURL(blob);
      setPdfUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return url;
      });

      // User requested explicitly that Generate CV should log the payload to Zustand state.
      useJobBoardStore.getState().setPendingResumeConfig(payload);
    } catch (error) {
      console.error(error);
    } finally {
      if (request === latestRequest.current) setIsGenerating(false);
    }
  };

  // Keep the debounced re-render pointed at the newest generatePreview closure.
  const generatePreviewRef = useRef(generatePreview);
  useEffect(() => {
    generatePreviewRef.current = generatePreview;
  });

  // Re-render the PDF shortly after the last spacing change.
  const renderedSpaces = useRef(config.lineSpaces);
  useEffect(() => {
    if (renderedSpaces.current === config.lineSpaces) return;
    const timer = setTimeout(() => {
      renderedSpaces.current = config.lineSpaces;
      generatePreviewRef.current();
    }, 500);
    return () => clearTimeout(timer);
  }, [config.lineSpaces]);

  const selectedTemplate = execTemplates.find(x => x._id === config.execTemplateId);
  const mergedDocument = resumeData && {
    ...resumeData,
    ...config,
    selectedExecutiveSummaryText:
      (config.type.includes("single") ? selectedTemplate?.shortSummary : selectedTemplate?.detailedSummary)
      || selectedTemplate?.content || config.selectedExecutiveSummaryText,
  };
  const documentData = mergedDocument && {
    ...mergedDocument,
    lineSpaces: withoutTrailingSpace(mergedDocument),
  };

  const handleDownload = () => {
    if (pdfUrl) {
      const a = document.createElement("a");
      a.href = pdfUrl;
      a.download = `custom_resume_${config.type}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  const handleApplyToJobClick = () => {
    let currentExecTemplateText = "";
    if (config.execTemplateId) {
      const t = execTemplates.find(x => x._id === config.execTemplateId);
      if (t) {
        currentExecTemplateText = config.type.includes("single") ? (t.shortSummary || t.content) : (t.detailedSummary || t.content);
      }
    }
    setTempExecSummary(currentExecTemplateText || config.selectedExecutiveSummaryText || resumeData?.generalExecutiveSummary?.detailedSummary || resumeData?.generalExecutiveSummary?.content || "");
    setShowExecSummaryModal(true);
  };

  const saveToJob = async () => {
    if (!jobId || !resumeData) return;
    const currentExecTemplateText = config.selectedExecutiveSummaryText
      || execTemplates.find((template: any) => template._id === config.execTemplateId)?.detailedSummary
      || "";
    const customData = {
      ...resumeData,
      ...config,
      selectedExecutiveSummaryText: currentExecTemplateText,
    };
    const response = await fetch(`/api/jobs/${jobId}/cv`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customData, execSummaryId: config.execTemplateId || "" }),
    });
    const data = await response.json();
    if (!data.success) {
      window.alert(data.error || "Failed to save CV");
      return;
    }
    router.push(`/dashboard/job-apply?openJob=${jobId}`);
  };

  const confirmApplyToJob = () => {
    const payload = {
      ...resumeData,
      ...config,
      selectedExecutiveSummaryText: tempExecSummary
    };
    

    useJobBoardStore.getState().setPendingResumeConfig(payload);
    router.push("/dashboard/job-apply?newApplication=true");
  };

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-120px)] -mt-3 relative md:pb-0 pb-20 md:pt-0">
      {jobId && (
        <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
          <span className="text-sm font-medium">Editing CV for {config.targetCompany || "job"} – {config.targetPosition || "position"}</span>
          <div className="flex gap-2">
            <button onClick={saveToJob} className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white">Save to job</button>
            <button onClick={() => router.push("/dashboard/job-apply?openJob=" + jobId)} className="rounded-md border px-3 py-1.5 text-xs">Discard</button>
          </div>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-6 md:flex-row overflow-hidden">
      {/* Left sidebar: Controls */}
    <ControlSide
    config={config}
    setConfig={setConfig}
    resumeData={resumeData}
    setResumeData={setResumeData}
    execTemplates={execTemplates}
    refreshTemplates={refreshTemplates}
    activeTab={activeTab}
    setActiveTab={setActiveTab}
    generatePreview={generatePreview}
    handleDownload={handleDownload}
    pdfUrl={pdfUrl}
    isGenerating={isGenerating}
    handleApplyToJobClick={handleApplyToJobClick}
    isSidebarOpen={isSidebarOpen}
    setIsSidebarOpen={setIsSidebarOpen}
    />

      {/* Right side: PDF Preview */}
      <div className="flex-1 overflow-hidden">
        <PDFView
          config={config}
          handleDownload={handleDownload}
          pdfUrl={pdfUrl}
          setConfig={setConfig}
          documentData={documentData}
        />
      </div>

      {showExecSummaryModal && (
       <ExecutiveSummaryModel
         setShowExecSummaryModal={setShowExecSummaryModal}
         tempExecSummary={tempExecSummary}
         setTempExecSummary={setTempExecSummary}
         confirmApplyToJob={confirmApplyToJob}
       />
      )}
      </div>
    </div>
  );
}
