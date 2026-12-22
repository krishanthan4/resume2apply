/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useEffect, useState } from "react";
import { FileText, Plus } from "lucide-react";
import TemplateCreator from "./TemplateCreator";
import ExecutiveSummaryTemplateSeletor from "./Selectors/ExecutiveSummaryTemplateSeletor";
import ExecSummaryTemplatesModal from "./ExecSummaryTemplatesModal";
import { Input } from "@/app/components/ui/Input";
import { Label } from "@/app/components/ui/Label";
import { Button } from "@/app/components/ui";
import { applyTemplateConfig, captureTemplateConfig } from "@/app/utils/resumeTemplateConfig";

interface TemplatesTabContentProps {
  config: any;
  setConfig: React.Dispatch<React.SetStateAction<any>>;
  execTemplates: any[];
  refreshTemplates: () => Promise<void>;
  resumeData: any;
  setResumeData: React.Dispatch<React.SetStateAction<any>>;
}

export default function TemplatesTabContent({
  config,
  setConfig,
  execTemplates,
  refreshTemplates,
  resumeData,
  setResumeData,
}: TemplatesTabContentProps) {
  const [showTemplateCreator, setShowTemplateCreator] = useState(false);
  const [showExecModal, setShowExecModal] = useState(false);
  const [resumeTemplates, setResumeTemplates] = useState<any[]>([]);
  const [templateError, setTemplateError] = useState("");

  const loadResumeTemplates = async () => {
    setTemplateError("");
    try {
      const response = await fetch("/api/resume-templates");
      const data = await response.json();
      if (!data.success) throw new Error(data.error || "Failed to load templates");
      setResumeTemplates(data.data || []);
    } catch (error) {
      setTemplateError(error instanceof Error ? error.message : "Failed to load templates");
    }
  };

  useEffect(() => { void loadResumeTemplates(); }, []);

  const applyTemplate = (template: any) => {
    const applied = applyTemplateConfig(template, resumeData || {}, config);
    setConfig(applied.config);
    setResumeData(applied.resumeData);
  };

  const saveCurrent = async () => {
    const name = window.prompt("Template name");
    if (!name) return;
    const description = window.prompt("Description (optional)") || "";
    const keywordsText = window.prompt("Keywords, comma-separated") || "";
    const response = await fetch("/api/resume-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description,
        keywords: keywordsText.split(","),
        config: captureTemplateConfig(config, resumeData),
        execSummaryId: config.execTemplateId || null,
      }),
    });
    const data = await response.json();
    if (data.success) await loadResumeTemplates();
    else setTemplateError(data.error || "Failed to save template");
  };

  const updateTemplate = async (template: any) => {
    if (!window.confirm(`Update "${template.name}" with the current settings?`)) return;
    const response = await fetch(`/api/resume-templates/${template._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config: captureTemplateConfig(config, resumeData) }),
    });
    const data = await response.json();
    if (data.success) await loadResumeTemplates();
    else setTemplateError(data.error || "Failed to update template");
  };

  const renameTemplate = async (template: any) => {
    const name = window.prompt("New name", template.name);
    if (!name) return;
    const description = window.prompt("Description", template.description || "") ?? template.description;
    const keywordsText = window.prompt("Keywords", (template.keywords || []).join(", "));
    const response = await fetch(`/api/resume-templates/${template._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, keywords: keywordsText === null ? template.keywords : keywordsText.split(",") }),
    });
    const data = await response.json();
    if (data.success) await loadResumeTemplates();
    else setTemplateError(data.error || "Failed to rename template");
  };

  const deleteTemplate = async (template: any) => {
    if (!window.confirm(`Delete "${template.name}"?`)) return;
    await fetch(`/api/resume-templates/${template._id}`, { method: "DELETE" });
    await loadResumeTemplates();
  };

  const setDefault = async (template: any) => {
    await fetch(`/api/resume-templates/${template._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    await loadResumeTemplates();
  };

  const duplicateTemplate = async (template: any) => {
    const response = await fetch("/api/resume-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `${template.name} Copy`,
        description: template.description,
        keywords: template.keywords,
        config: template.config,
        execSummaryId: template.execSummaryId || null,
        coverLetterId: template.coverLetterId || null,
      }),
    });
    const data = await response.json();
    if (data.success) await loadResumeTemplates();
    else setTemplateError(data.error || "Failed to duplicate template");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 style={{ fontSize: 13, fontWeight: 600 }}>Resume templates</h3>
          <Button onClick={saveCurrent} style={{ padding: "4px 8px", fontSize: 11 }}>Save current</Button>
        </div>
        {templateError && <p style={{ fontSize: 12, color: "#dc2626" }}>{templateError}</p>}
        {resumeTemplates.map((template) => (
          <div key={template._id} style={{ border: "1px solid #e4e4e7", borderRadius: 8, padding: 10, background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <div>
                <strong style={{ fontSize: 12 }}>{template.name}</strong>
                {template.isDefault && <span style={{ marginLeft: 6, fontSize: 10, color: "#16a34a" }}>Default</span>}
                {template.source === "ai" && <span style={{ marginLeft: 6, fontSize: 10, color: "#2563eb" }}>AI</span>}
              </div>
              <Button onClick={() => applyTemplate(template)} style={{ padding: "3px 6px", fontSize: 10 }}>Apply</Button>
            </div>
            {template.description && <p style={{ fontSize: 11, color: "#71717a", marginTop: 4 }}>{template.description}</p>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
              {(template.keywords || []).map((keyword: string) => <span key={keyword} style={{ fontSize: 10, background: "#f4f4f5", borderRadius: 10, padding: "2px 6px" }}>{keyword}</span>)}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
              <button onClick={() => updateTemplate(template)} style={{ fontSize: 10 }}>Update</button>
              <button onClick={() => renameTemplate(template)} style={{ fontSize: 10 }}>Edit</button>
              <button onClick={() => duplicateTemplate(template)} style={{ fontSize: 10 }}>Duplicate</button>
              <button onClick={() => setDefault(template)} style={{ fontSize: 10 }}>Set default</button>
              <button onClick={() => deleteTemplate(template)} style={{ fontSize: 10, color: "#dc2626" }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #e4e4e7", paddingBottom: 8 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: "#18181b", display: "flex", alignItems: "center", gap: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>
          <FileText size={14} /> Custom CV Data
        </h3>
        <Button
          onClick={() => setShowTemplateCreator(!showTemplateCreator)}
          className="btn-secondary"
          style={{ padding: "4px 8px", fontSize: 11 }}
        >
          <Plus size={12} /> Quick Template
        </Button>
      </div>

      {showTemplateCreator && (
        <TemplateCreator
          onTemplateCreated={() => {
            refreshTemplates();
            setShowTemplateCreator(false);
          }}
        />
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <Label style={{ fontSize: 12, fontWeight: 500, color: "#52525b" }}>Applying Company Name</Label>
          <Input
            type="text"
            value={config.targetCompany || ""}
            onChange={(e) => setConfig({ ...config, targetCompany: e.target.value })}
            className="input-field"
            placeholder="Enter company name..."
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <Label style={{ fontSize: 12, fontWeight: 500, color: "#52525b" }}>Applying Job Position</Label>
          <Input
            type="text"
            value={config.targetPosition || ""}
            onChange={(e) => setConfig({ ...config, targetPosition: e.target.value })}
            className="input-field"
            placeholder="Enter job position..."
          />
        </div>
        
        <ExecutiveSummaryTemplateSeletor
          config={config}
          setConfig={setConfig}
          execTemplates={execTemplates}
          onOpenManageModal={() => setShowExecModal(true)}
        />
      </div>

      {showExecModal && (
        <ExecSummaryTemplatesModal
          onClose={() => setShowExecModal(false)}
          onTemplatesUpdated={refreshTemplates}
        />
      )}
    </div>
  );
}
