import React, { useState } from "react";
import { ArrowUp, ArrowDown, ChevronDown, ChevronUp } from "lucide-react";
import { Input } from "@/app/components/ui/Input";
import { TextArea } from "@/app/components/ui/TextArea";

const moveUp = (list: any[], index: number) => {
  if (index === 0) return list;
  const newList = [...list];
  [newList[index - 1], newList[index]] = [newList[index], newList[index - 1]];
  return newList;
};

const moveDown = (list: any[], index: number) => {
  if (index === list.length - 1) return list;
  const newList = [...list];
  [newList[index + 1], newList[index]] = [newList[index], newList[index + 1]];
  return newList;
};

export default function ReorderContent({ resumeData, setResumeData, config, setConfig }: { resumeData: any, setResumeData: any, config?: any, setConfig?: any }) {
  const [expandedExp, setExpandedExp] = useState<number | null>(null);
  const [expandedProj, setExpandedProj] = useState<number | null>(null);

  if (!resumeData) return null;

  const updateList = (key: string, newList: any) => {
    setResumeData({ ...resumeData, [key]: newList });
  };

  const handleExpChange = (index: number, field: string, value: any) => {
    const newList = [...resumeData.experiences];
    newList[index][field] = value;
    updateList("experiences", newList);
  };

  const handleProjChange = (index: number, field: string, value: any) => {
    const newList = [...resumeData.projects];
    newList[index][field] = value;
    updateList("projects", newList);
  };

  const handleSkillChange = (index: number, value: string) => {
    const newList = [...resumeData.skillsData];
    newList[index].skills = value.split(",");
    updateList("skillsData", newList);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
      {/* SECTIONS REODERING */}
      {config?.sectionsOrder && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={{ fontSize: 13, fontWeight: 600, color: "#18181b", display: "flex", alignItems: "center", gap: 6, textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid #e4e4e7", paddingBottom: 8 }}>
            Section Priority
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {config.sectionsOrder.map((secName: string, index: number) => (
              <div key={secName} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: "#ffffff", border: "1px solid #e4e4e7", borderRadius: 8, boxShadow: "0 1px 2px rgba(0,0,0,0.02)" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <button type="button" disabled={index === 0} onClick={() => setConfig && setConfig({...config, sectionsOrder: moveUp(config.sectionsOrder, index)})} style={{ background: "none", border: "none", cursor: index === 0 ? "default" : "pointer", opacity: index === 0 ? 0.3 : 1, padding: 0, display: "flex" }}>
                    <ArrowUp size={14} color="#52525b" />
                  </button>
                  <button type="button" disabled={index === config.sectionsOrder.length - 1} onClick={() => setConfig && setConfig({...config, sectionsOrder: moveDown(config.sectionsOrder, index)})} style={{ background: "none", border: "none", cursor: index === config.sectionsOrder.length - 1 ? "default" : "pointer", opacity: index === config.sectionsOrder.length - 1 ? 0.3 : 1, padding: 0, display: "flex" }}>
                    <ArrowDown size={14} color="#52525b" />
                  </button>
                </div>
                <div style={{ fontSize: 13, fontWeight: 500, textTransform: "uppercase", color: "#18181b" }}>{secName.replace(/([A-Z])/g, ' $1').trim()}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EXPERIENCES */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: "#18181b", display: "flex", alignItems: "center", gap: 6, textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid #e4e4e7", paddingBottom: 8 }}>
          Experiences
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(resumeData.experiences || []).map((exp: any, index: number) => (
            <div key={exp._key || index} style={{ display: "flex", flexDirection: "column", gap: 12, padding: "12px", background: "#ffffff", border: "1px solid #e4e4e7", borderRadius: 8, boxShadow: "0 1px 2px rgba(0,0,0,0.02)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }} onClick={() => setExpandedExp(expandedExp === index ? null : index)}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }} onClick={(e) => e.stopPropagation()}>
                    <button type="button" disabled={index === 0} onClick={(e) => { e.stopPropagation(); updateList("experiences", moveUp(resumeData.experiences || [], index)); }} style={{ background: "none", border: "none", cursor: index === 0 ? "default" : "pointer", opacity: index === 0 ? 0.3 : 1, padding: 0, display: "flex" }}>
                      <ArrowUp size={14} color="#52525b" />
                    </button>
                    <button type="button" disabled={index === (resumeData.experiences || []).length - 1} onClick={(e) => { e.stopPropagation(); updateList("experiences", moveDown(resumeData.experiences || [], index)); }} style={{ background: "none", border: "none", cursor: index === (resumeData.experiences || []).length - 1 ? "default" : "pointer", opacity: index === (resumeData.experiences || []).length - 1 ? 0.3 : 1, padding: 0, display: "flex" }}>
                      <ArrowDown size={14} color="#52525b" />
                    </button>
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: "#18181b" }}>{exp.company}</div>
                    <div style={{ fontSize: 12, color: "#71717a" }}>{exp.title}</div>
                  </div>
                </div>
                {expandedExp === index ? <ChevronUp size={16} color="#71717a" /> : <ChevronDown size={16} color="#71717a" />}
              </div>
              
              {expandedExp === index && (
                <div style={{ paddingLeft: 26, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 12, color: "#52525b" }}>Bullets (Achievements):</div>
                  <TextArea 
                    className="textarea-field"
                    style={{ minHeight: 120, fontSize: 13 }}
                    value={(exp.achievements || []).join("\n")}
                    onChange={(e) => handleExpChange(index, "achievements", e.target.value.split("\n"))}
                    placeholder="One achievement per line..."
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* PROJECTS */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: "#18181b", display: "flex", alignItems: "center", gap: 6, textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid #e4e4e7", paddingBottom: 8 }}>
          Projects
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(resumeData.projects || []).map((proj: any, index: number) => (
            <div key={proj._key || index} style={{ display: "flex", flexDirection: "column", gap: 12, padding: "12px", background: "#ffffff", border: "1px solid #e4e4e7", borderRadius: 8, boxShadow: "0 1px 2px rgba(0,0,0,0.02)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }} onClick={() => setExpandedProj(expandedProj === index ? null : index)}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }} onClick={(e) => e.stopPropagation()}>
                    <button type="button" disabled={index === 0} onClick={(e) => { e.stopPropagation(); updateList("projects", moveUp(resumeData.projects || [], index)); }} style={{ background: "none", border: "none", cursor: index === 0 ? "default" : "pointer", opacity: index === 0 ? 0.3 : 1, padding: 0, display: "flex" }}>
                      <ArrowUp size={14} color="#52525b" />
                    </button>
                    <button type="button" disabled={index === (resumeData.projects || []).length - 1} onClick={(e) => { e.stopPropagation(); updateList("projects", moveDown(resumeData.projects || [], index)); }} style={{ background: "none", border: "none", cursor: index === (resumeData.projects || []).length - 1 ? "default" : "pointer", opacity: index === (resumeData.projects || []).length - 1 ? 0.3 : 1, padding: 0, display: "flex" }}>
                      <ArrowDown size={14} color="#52525b" />
                    </button>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: "#18181b" }}>{proj.title}</div>
                </div>
                {expandedProj === index ? <ChevronUp size={16} color="#71717a" /> : <ChevronDown size={16} color="#71717a" />}
              </div>
              
              {expandedProj === index && (
                <div style={{ paddingLeft: 26, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 12, color: "#52525b" }}>Bullets (Description):</div>
                  <TextArea 
                    className="textarea-field"
                    style={{ minHeight: 100, fontSize: 13 }}
                    value={(proj.description || []).join("\n")}
                    onChange={(e) => handleProjChange(index, "description", e.target.value.split("\n"))}
                    placeholder="One description point per line..."
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* SKILLS */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: "#18181b", display: "flex", alignItems: "center", gap: 6, textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid #e4e4e7", paddingBottom: 8 }}>
          Skills
        </h3>
        
        {config?.type?.includes("single") && (
          <div style={{ background: "#fafafa", border: "1px solid #e4e4e7", borderRadius: 8, padding: 12, marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: "#52525b", marginBottom: 8 }}>Custom Skills for Single CV (2 bullets)</div>
            <Input 
              type="text" 
              className="input-field"
              style={{ padding: "6px 10px", fontSize: 13, marginBottom: 8 }}
              value={resumeData?.customSkillBullet1 || ""}
              onChange={(e) => {
                const newValue = e.target.value;
                setResumeData({ ...resumeData, customSkillBullet1: newValue });
                
                fetch("/api/resumeContent", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ 
                    _id: resumeData._id, 
                    customSkillBullet1: newValue,
                    customSkillBullet2: resumeData.customSkillBullet2
                  })
                });
              }}
              placeholder="Bullet point 1..."
            />
            <Input 
              type="text" 
              className="input-field"
              style={{ padding: "6px 10px", fontSize: 13 }}
              value={resumeData?.customSkillBullet2 || ""}
              onChange={(e) => {
                const newValue = e.target.value;
                setResumeData({ ...resumeData, customSkillBullet2: newValue });
                
                fetch("/api/resumeContent", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ 
                    _id: resumeData._id, 
                    customSkillBullet1: resumeData.customSkillBullet1,
                    customSkillBullet2: newValue
                  })
                });
              }}
              placeholder="Bullet point 2..."
            />
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 8, position: "relative" }}>
          {(resumeData.skillsData || []).map((skillGroup: any, index: number) => (
            <div key={skillGroup._key || index} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: "#ffffff", border: "1px solid #e4e4e7", borderRadius: 8, boxShadow: "0 1px 2px rgba(0,0,0,0.02)" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <button type="button" disabled={index === 0} onClick={() => updateList("skillsData", moveUp(resumeData.skillsData || [], index))} style={{ background: "none", border: "none", cursor: index === 0 ? "default" : "pointer", opacity: index === 0 ? 0.3 : 1, padding: 0, display: "flex" }}>
                  <ArrowUp size={14} color="#52525b" />
                </button>
                <button type="button" disabled={index === (resumeData.skillsData || []).length - 1} onClick={() => updateList("skillsData", moveDown(resumeData.skillsData || [], index))} style={{ background: "none", border: "none", cursor: index === (resumeData.skillsData || []).length - 1 ? "default" : "pointer", opacity: index === (resumeData.skillsData || []).length - 1 ? 0.3 : 1, padding: 0, display: "flex" }}>
                  <ArrowDown size={14} color="#52525b" />
                </button>
              </div>
              <div style={{ fontSize: 13, fontWeight: 500, color: "#18181b", width: 120 }}>{skillGroup.category}</div>
              <Input 
                type="text" 
                className="input-field"
                style={{ flex: 1, padding: "6px 10px", fontSize: 13 }}
                value={(skillGroup.skills || []).join(",")}
                onChange={(e) => handleSkillChange(index, e.target.value)}
                placeholder="Comma separated skills..."
                disabled={config?.type?.includes("single")}
              />
            </div>
          ))}
          {config?.type?.includes("single") && (
            <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,0.6)", borderRadius: 8, zIndex: 10 }}></div>
          )}
        </div>
      </div>
    </div>
  );
}
