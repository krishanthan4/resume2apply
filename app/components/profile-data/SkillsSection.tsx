import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import Field from "./Field";
import { TextArea } from "@/app/components/ui/TextArea";
import { Input } from "@/app/components/ui/Input";
import { Button, ConfirmationModal } from "@/app/components/ui";
import { useState } from "react";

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


function SkillsSection({ data, onChange }: { data: any, onChange: (d: any) => void }) {
  const items = data.skillsData || [];
  const add = () => onChange({ ...data, skillsData: [...items, { category: "", skills: [] }] });
  const [deleteIdx, setDeleteIdx] = useState<number | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const remove = (idx: number) => { setDeleteIdx(idx); setDeleteModalOpen(true); };
  const confirmDelete = () => {
    if (deleteIdx === null) return;
    const n = [...items]; n.splice(deleteIdx, 1); onChange({ ...data, skillsData: n });
    setDeleteModalOpen(false); setDeleteIdx(null);
  };
  const update = (idx: number, key: string, val: any) => { const n = [...items]; n[idx][key] = val; onChange({ ...data, skillsData: n }); };

  const updateCustom = (key: string, val: string) => onChange({ ...data, [key]: val });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: "#18181b" }}>Skills</h3>
        <Button variant='secondary' style={{ padding: "6px 12px", fontSize: 12 }} onClick={add}>
          <Plus size={13} /> Add Category
        </Button>
      </div>
      {items.map((item: any, i: number) => (
        <div key={i} style={{ background: "#fafafa", border: "1px solid #e4e4e7", borderRadius: 12, padding: "16px", position: "relative" }}>
          <div style={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 4 }}>
            <Button disabled={i === 0} onClick={() => onChange({ ...data, skillsData: moveUp(items, i) })} style={{ background: "none", border: "none", cursor: i === 0 ? "default" : "pointer", color: "#a1a1aa", display: "flex", padding: 4, opacity: i === 0 ? 0.3 : 1 }}>
              <ArrowUp size={14} />
            </Button>
            <Button disabled={i === items.length - 1} onClick={() => onChange({ ...data, skillsData: moveDown(items, i) })} style={{ background: "none", border: "none", cursor: i === items.length - 1 ? "default" : "pointer", color: "#a1a1aa", display: "flex", padding: 4, opacity: i === items.length - 1 ? 0.3 : 1 }}>
              <ArrowDown size={14} />
            </Button>
            <Button onClick={() => remove(i)} style={{ background: "none", border: "none", cursor: "pointer", color: "#a1a1aa", display: "flex", padding: 4 }}>
              <Trash2 size={14} />
            </Button>
          </div>
                <ConfirmationModal
                  isOpen={deleteModalOpen}
                  onClose={() => setDeleteModalOpen(false)}
                  onConfirm={confirmDelete}
                  title="Delete Skill Category"
                  message="Are you sure you want to delete this skill category? This action cannot be undone."
                  confirmText="Delete"
                  isDestructive={true}
                />
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label="Category Name (optional)"><Input placeholder="e.g. Frontend Development" value={item.category || ""} onChange={(e) => update(i, "category", e.target.value)} /></Field>
            <Field label="Skills (comma separated)">
              <TextArea placeholder="React, Next.js, TypeScript..." style={{ minHeight: 64 }} value={(item.skills || []).join(",")} onChange={(e) => update(i, "skills", e.target.value.split(","))} />
            </Field>
          </div>
        </div>
      ))}
      {items.length === 0 && (
         <div style={{ textAlign: "center", padding: 32, fontSize: 13, color: "#a1a1aa", background: "#fafafa", border: "1px dashed #e4e4e7", borderRadius: 8 }}>No skill entries. Click Add.</div>
      )}

      <div style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid #e4e4e7", display: "flex", flexDirection: "column", gap: 16 }}>
        <h4 style={{ fontSize: 13, fontWeight: 700, color: "#18181b" }}>Custom Skill Bullets (Single Page)</h4>
        <Field label="Custom Bullet 1">
          <Input placeholder="e.g. Expert in cloud architecture and distributed systems" value={data.customSkillBullet1 || ""} onChange={(e) => updateCustom("customSkillBullet1", e.target.value)} />
        </Field>
        <Field label="Custom Bullet 2">
          <Input placeholder="e.g. Proven track record of delivering 10+ high-traffic apps" value={data.customSkillBullet2 || ""} onChange={(e) => updateCustom("customSkillBullet2", e.target.value)} />
        </Field>
      </div>
    </div>
  );
}

export default SkillsSection;