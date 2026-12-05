import { Fragment, KeyboardEvent, useState } from "react";
import getEditorLines from "../resume-template/getEditorLines";
import type { LineSpaces } from "../resume-template/lineSpacing";

function SpacingEditor({ data, setConfig }: { data: any; setConfig: (config: any) => void }) {
  const spaces: LineSpaces = data?.lineSpaces || {};
  const lines = getEditorLines(data);
  const lastLineId = lines[lines.length - 1]?.id;

  const [selected, setSelected] = useState<string | null>(null);

  const change = (id: string, delta: number) =>
    setConfig((prev: any) => {
      if (id === lastLineId && delta > 0) return prev;
      const next = { ...prev.lineSpaces };
      const count = (next[id] || 0) + delta;
      if (count > 0) next[id] = count;
      else delete next[id];
      return { ...prev, lineSpaces: next };
    });

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    if (e.key === "Enter") {
      e.preventDefault(); // stops the button's own click
      change(id, 1);
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      change(id, -1);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const buttons = Array.from(e.currentTarget.parentElement!.querySelectorAll("button[data-line]")) as HTMLButtonElement[];
      buttons[buttons.indexOf(e.currentTarget) + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
    }
  };

  return (
    <div className="w-full md:w-80 shrink-0 border-r border-zinc-200 bg-white flex flex-col min-h-0">
      <div className="px-3 py-2 border-b border-zinc-200 text-xs text-zinc-500 flex justify-between gap-2">
        <span>Click a line. Enter adds a blank line below it, Backspace removes it. The final line cannot take space.</span>
        <button type="button" className="underline shrink-0" onClick={() => setConfig((prev: any) => ({ ...prev, lineSpaces: {} }))}>
          Reset
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {lines.map((line) => (
          <Fragment key={line.id}>
            {line.section && <p className="px-2 pt-3 pb-1 text-[11px] font-bold uppercase text-zinc-400">{line.section}</p>}
            <button
              type="button"
              data-line
              title={line.text}
              onClick={(e) => e.currentTarget.focus()}
              onFocus={() => setSelected(line.id)}
              onKeyDown={(e) => onKeyDown(e, line.id)}
              className="block w-full truncate text-left text-xs px-2 py-1 rounded cursor-text hover:bg-zinc-100 focus:bg-blue-50 focus:outline-2 focus:outline-blue-400"
            >
              {line.text}
            </button>
            {Array.from({ length: spaces[line.id] || 0 }, (_, i) => (
              <div key={i} className="mx-2 h-5 border-l-2 border-blue-300 pl-2 text-[10px] leading-5 text-blue-400">blank line</div>
            ))}
          </Fragment>
        ))}
      </div>
      {/* For touch devices, which have no Enter key here */}
      <div className="flex gap-2 p-2 border-t border-zinc-200 text-xs">
        <button type="button" disabled={!selected || selected === lastLineId} onClick={() => change(selected!, 1)} className="flex-1 border rounded py-1 disabled:opacity-40">+ Space</button>
        <button type="button" disabled={!selected} onClick={() => change(selected!, -1)} className="flex-1 border rounded py-1 disabled:opacity-40">- Space</button>
      </div>
    </div>
  );
}

export default SpacingEditor;
