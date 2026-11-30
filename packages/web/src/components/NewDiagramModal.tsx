import React, { useState } from 'react';
import { X } from 'lucide-react';
import { DIAGRAM_TEMPLATES } from '../templates';
import { useEditorStore } from '../store';

interface NewDiagramModalProps {
  open: boolean;
  onClose: () => void;
}

export const NewDiagramModal: React.FC<NewDiagramModalProps> = ({ open, onClose }) => {
  const createNewDiagram = useEditorStore((s) => s.createNewDiagram);
  const [name, setName] = useState('my-model');
  const [templateId, setTemplateId] = useState(DIAGRAM_TEMPLATES[0].id);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().replace(/\.mt\.json$/, '') || 'untitled-model';
    const tpl =
      DIAGRAM_TEMPLATES.find((t) => t.id === templateId) ?? DIAGRAM_TEMPLATES[0];
    const doc = JSON.parse(JSON.stringify(tpl.document));
    doc.meta.title = clean
      .split(/[-_]+/)
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
    await createNewDiagram(`${clean}.mt.json`, doc);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="pop-in w-full max-w-md rounded-2xl border border-[#e7e5e0] bg-[#fbfaf8] p-5 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-[#1f2328]">
              New Model Architecture
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[#6b7280]">
              Creates a local Git-friendly <code className="font-mono">*.mt.json</code> file
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-[11.5px] font-medium text-[#4b5563]">
            File Name
          </label>
          <div className="flex items-center gap-1">
            <input
              autoFocus
              className="field-input font-mono"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. llama-mla"
            />
            <span className="font-mono text-[11.5px] text-[#9ca3af]">.mt.json</span>
          </div>
        </div>

        <div className="mb-5">
          <label className="mb-1.5 block text-[11.5px] font-medium text-[#4b5563]">
            Starter Template
          </label>
          <div className="flex flex-col gap-1.5">
            {DIAGRAM_TEMPLATES.map((tpl) => {
              const active = tpl.id === templateId;
              return (
                <button
                  type="button"
                  key={tpl.id}
                  onClick={() => setTemplateId(tpl.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    active
                      ? 'border-[#3b6ea8] bg-[#e6eef7]/60'
                      : 'border-[#e7e5e0] bg-white hover:border-[#d1cfc9]'
                  }`}
                >
                  <div className="text-[12px] font-medium text-[#1f2328]">{tpl.name}</div>
                  <div className="mt-0.5 text-[11px] text-[#6b7280]">{tpl.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Create Diagram
          </button>
        </div>
      </form>
    </div>
  );
};
