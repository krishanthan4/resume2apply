import React, { useState } from 'react'
import Nav from './Nav'
import PreviewArea from './PreviewArea'
import SpacingEditor from './SpacingEditor'

function PDFView({config, handleDownload, pdfUrl, setConfig, documentData}: {documentData: any, config: any, handleDownload: () => void, pdfUrl: string | null, setConfig: (config: any) => void}) {
  const [isEditing, setIsEditing] = useState(false)

  return (
    <div className="h-full flex-1 bg-white border border-zinc-200 rounded-[14px] shadow-sm flex flex-col overflow-hidden">
      <Nav config={config} handleDownload={handleDownload} pdfUrl={pdfUrl} setConfig={setConfig} />
      <div className="flex justify-end px-3 py-1.5 border-b border-zinc-200">
        <button
          type="button"
          disabled={!documentData}
          onClick={() => setIsEditing((v) => !v)}
          className="text-xs border border-zinc-300 rounded-md px-3 py-1 disabled:opacity-40"
        >
          {isEditing ? 'Done' : 'Edit spacing'}
        </button>
      </div>
      <div className="flex-1 min-h-0 flex flex-col md:flex-row">
        {isEditing && documentData && <SpacingEditor data={documentData} setConfig={setConfig} />}
        <div className="flex-1 min-h-0 overflow-y-auto bg-zinc-100 flex flex-col">
          <PreviewArea pdfUrl={pdfUrl} />
        </div>
      </div>
    </div>
  )
}


export default PDFView