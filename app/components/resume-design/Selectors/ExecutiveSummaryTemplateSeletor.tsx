import React from "react";
import { Label } from "@/app/components/ui/Label";
import { Select } from "@/app/components/ui/Select";
import { Settings2 } from "lucide-react";

export default function ExecutiveSummaryTemplateSeletor({
  config,
  setConfig,
  execTemplates,
  onOpenManageModal,
}: {
  config: any;
  setConfig: React.Dispatch<React.SetStateAction<any>>;
  execTemplates: any[];
  onOpenManageModal?: () => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Label style={{ fontSize: 12, fontWeight: 500, color: "#52525b" }}>
          Executive Summary Template
        </Label>
        {onOpenManageModal && (
          <button
            type="button"
            onClick={onOpenManageModal}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              fontSize: 11,
              fontWeight: 500,
              color: "#2563eb",
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Settings2 size={12} /> Manage
          </button>
        )}
      </div>

      {(execTemplates || []).length === 0 ? (
        <div style={{ fontSize: 12, color: "#71717a", fontStyle: "italic", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span>No templates found.</span>
          {onOpenManageModal && (
            <button
              type="button"
              onClick={onOpenManageModal}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                fontSize: 11,
                fontWeight: 600,
                color: "#18181b",
                textDecoration: "underline",
              }}
            >
              + Create Template
            </button>
          )}
        </div>
      ) : (
        <Select
          value={config.execTemplateId || ""}
          onChange={(e) => setConfig({ ...config, execTemplateId: e.target.value })}
          className="input-field"
        >
          <option value="">-- Select Template --</option>
          {execTemplates.map((t) => (
            <option key={t._id} value={t._id}>
              {t.title}
            </option>
          ))}
        </Select>
      )}
    </div>
  );
}