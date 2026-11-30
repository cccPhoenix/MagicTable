import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronsDownUp,
  ChevronsUpDown,
  Code2,
  Copy,
  FileCode,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Ungroup,
  Upload,
} from 'lucide-react';
import {
  MACRO_CATALOG,
  THEMES,
  type DiagramDocument,
  type DiagramEdge,
  type DiagramNode,
  type FlowDirection,
  type MacroNode,
  type PillStackItem,
  type PortSide,
  type SemanticRole,
  type ThemeId,
} from '@magictable/schema';
import { useEditorStore } from '../store';

const SEMANTIC_ROLES: SemanticRole[] = [
  'backbone',
  'vision',
  'prompt',
  'action',
  'caption',
  'bbox',
  'expert',
  'attention',
  'norm',
  'accent',
  'surface',
  'overlay',
  'neutral',
];

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#9ca3af]">
    {children}
  </div>
);

const FieldRow: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className="flex flex-col gap-1">
    <label className="text-[11px] font-medium text-[#4b5563]">{label}</label>
    {children}
  </div>
);

export const InspectorDrawer: React.FC = () => {
  const document = useEditorStore((s) => s.document);
  const selectedNodeIds = useEditorStore((s) => s.selectedNodeIds);
  const selectedEdgeId = useEditorStore((s) => s.selectedEdgeId);
  const inspectorTab = useEditorStore((s) => s.inspectorTab);
  const setInspectorTab = useEditorStore((s) => s.setInspectorTab);

  const commitDocument = useEditorStore((s) => s.commitDocument);
  const deleteSelection = useEditorStore((s) => s.deleteSelection);
  const duplicateSelection = useEditorStore((s) => s.duplicateSelection);
  const toggleMacroExpand = useEditorStore((s) => s.toggleMacroExpand);
  const ungroupMacro = useEditorStore((s) => s.ungroupMacro);
  const tidyLayout = useEditorStore((s) => s.tidyLayout);
  const uploadAndAttachImage = useEditorStore((s) => s.uploadAndAttachImage);
  const showToast = useEditorStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [newHpKey, setNewHpKey] = useState('');
  const [newHpVal, setNewHpVal] = useState('');

  const selectedNode: DiagramNode | null =
    document && selectedNodeIds.length === 1
      ? document.nodes.find((n) => n.id === selectedNodeIds[0]) ?? null
      : null;

  const selectedEdge: DiagramEdge | null =
    document && selectedEdgeId
      ? document.edges.find((e) => e.id === selectedEdgeId) ?? null
      : null;

  useEffect(() => {
    if (selectedNode) {
      setJsonDraft(JSON.stringify(selectedNode, null, 2));
      setJsonError(null);
    } else if (selectedEdge) {
      setJsonDraft(JSON.stringify(selectedEdge, null, 2));
      setJsonError(null);
    } else if (document) {
      setJsonDraft(JSON.stringify(document, null, 2));
      setJsonError(null);
    }
  }, [selectedNode, selectedEdge, document]);

  if (!document) {
    return (
      <aside className="flex w-80 shrink-0 flex-col border-l border-[#e7e5e0] bg-[#fbfaf8] p-4 text-xs text-[#6b7280]">
        Open a diagram to inspect modules, tensor shapes, and styling.
      </aside>
    );
  }

  const theme = THEMES[document.meta.theme ?? 'academic-pastel'];

  const patchNode = (
    nodeId: string,
    updater: (n: DiagramNode) => DiagramNode,
    immediateSave = false,
  ) => {
    const nextDoc: DiagramDocument = {
      ...document,
      nodes: document.nodes.map((n) => (n.id === nodeId ? updater(n) : n)),
    };
    void commitDocument(nextDoc, { pushHistory: true, immediateSave });
  };

  const patchEdge = (
    edgeId: string,
    updater: (e: DiagramEdge) => DiagramEdge,
    immediateSave = false,
  ) => {
    const nextDoc: DiagramDocument = {
      ...document,
      edges: document.edges.map((e) => (e.id === edgeId ? updater(e) : e)),
    };
    void commitDocument(nextDoc, { pushHistory: true, immediateSave });
  };

  // Multi-node selection panel
  if (selectedNodeIds.length > 1) {
    return (
      <aside className="flex w-80 shrink-0 flex-col border-l border-[#e7e5e0] bg-[#fbfaf8]">
        <div className="border-b border-[#e7e5e0] px-4 py-3">
          <div className="text-[13px] font-semibold text-[#1f2328]">
            {selectedNodeIds.length} Modules Selected
          </div>
          <div className="mt-0.5 text-[11px] text-[#6b7280]">
            Drag together on canvas or batch-edit below
          </div>
        </div>
        <div className="flex flex-col gap-2 p-4">
          <button
            className="btn justify-center"
            onClick={() => void tidyLayout(selectedNodeIds)}
          >
            <RotateCcw size={13} />
            <span>Reset Selected Positions</span>
          </button>
          <button className="btn justify-center" onClick={() => void duplicateSelection()}>
            <Copy size={13} />
            <span>Duplicate Selected</span>
          </button>
          <button
            className="btn justify-center !border-red-200 !text-red-700 hover:!bg-red-50"
            onClick={() => void deleteSelection()}
          >
            <Trash2 size={13} />
            <span>Delete Selected</span>
          </button>
        </div>
      </aside>
    );
  }

  // Edge Inspector
  if (selectedEdge) {
    return (
      <aside className="flex w-80 shrink-0 flex-col border-l border-[#e7e5e0] bg-[#fbfaf8]">
        <div className="flex items-center justify-between border-b border-[#e7e5e0] px-4 py-3">
          <div>
            <div className="text-[13px] font-semibold text-[#1f2328]">Connector</div>
            <div className="font-mono text-[10.5px] text-[#6b7280]">
              {selectedEdge.from} → {selectedEdge.to}
            </div>
          </div>
          <button
            className="icon-btn !text-red-600 hover:!bg-red-50"
            onClick={() => void deleteSelection()}
            title="Delete connector"
          >
            <Trash2 size={14} />
          </button>
        </div>

        <div className="scroll-thin flex flex-1 flex-col gap-4 overflow-y-auto p-4">
          <FieldRow label="Label (supports $LaTeX$)">
            <input
              className="field-input font-mono"
              value={selectedEdge.label ?? ''}
              placeholder="e.g. $h_t \in \mathbb{R}^{T\times d}$"
              onChange={(e) =>
                patchEdge(selectedEdge.id, (ed) => ({
                  ...ed,
                  label: e.target.value || undefined,
                }))
              }
            />
          </FieldRow>

          <div className="grid grid-cols-2 gap-2.5">
            <FieldRow label="Line Style">
              <select
                className="field-input"
                value={selectedEdge.style}
                onChange={(e) =>
                  patchEdge(
                    selectedEdge.id,
                    (ed) => ({ ...ed, style: e.target.value as DiagramEdge['style'] }),
                    true,
                  )
                }
              >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
              </select>
            </FieldRow>

            <FieldRow label="Routing">
              <select
                className="field-input"
                value={selectedEdge.routing}
                onChange={(e) =>
                  patchEdge(
                    selectedEdge.id,
                    (ed) => ({ ...ed, routing: e.target.value as DiagramEdge['routing'] }),
                    true,
                  )
                }
              >
                <option value="orthogonal">Orthogonal</option>
                <option value="vertical">Vertical Snap</option>
                <option value="horizontal">Horizontal</option>
                <option value="straight">Straight</option>
                <option value="curved">Curved</option>
              </select>
            </FieldRow>

            <FieldRow label="Arrowhead">
              <select
                className="field-input"
                value={selectedEdge.arrow}
                onChange={(e) =>
                  patchEdge(
                    selectedEdge.id,
                    (ed) => ({ ...ed, arrow: e.target.value as DiagramEdge['arrow'] }),
                    true,
                  )
                }
              >
                <option value="end">End →</option>
                <option value="start">← Start</option>
                <option value="both">↔ Both</option>
                <option value="none">None —</option>
              </select>
            </FieldRow>

            <FieldRow label="Parallel Bundle">
              <input
                type="number"
                min={1}
                max={8}
                className="field-input font-mono"
                value={selectedEdge.bundleCount ?? 1}
                onChange={(e) =>
                  patchEdge(selectedEdge.id, (ed) => ({
                    ...ed,
                    bundleCount: Math.max(1, Math.min(8, Number(e.target.value) || 1)),
                  }))
                }
              />
            </FieldRow>

            <FieldRow label="From Port">
              <select
                className="field-input"
                value={selectedEdge.fromPort}
                onChange={(e) =>
                  patchEdge(
                    selectedEdge.id,
                    (ed) => ({ ...ed, fromPort: e.target.value as PortSide }),
                    true,
                  )
                }
              >
                {(['auto', 'top', 'bottom', 'left', 'right'] as const).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </FieldRow>

            <FieldRow label="To Port">
              <select
                className="field-input"
                value={selectedEdge.toPort}
                onChange={(e) =>
                  patchEdge(
                    selectedEdge.id,
                    (ed) => ({ ...ed, toPort: e.target.value as PortSide }),
                    true,
                  )
                }
              >
                {(['auto', 'top', 'bottom', 'left', 'right'] as const).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </FieldRow>
          </div>

          {selectedEdge.waypoints && selectedEdge.waypoints.length > 0 && (
            <button
              className="btn justify-center"
              onClick={() =>
                patchEdge(selectedEdge.id, (ed) => ({ ...ed, waypoints: undefined }), true)
              }
            >
              <RotateCcw size={13} />
              <span>Clear Manual Waypoints ({selectedEdge.waypoints.length})</span>
            </button>
          )}

          <div className="border-t border-[#e7e5e0] pt-3">
            <SectionLabel>Study Notes</SectionLabel>
            <div className="flex flex-col gap-2.5">
              <FieldRow label="Tensor Shape">
                <input
                  className="field-input font-mono"
                  placeholder="e.g. [B, T, D]"
                  value={selectedEdge.inspect?.tensorShape ?? ''}
                  onChange={(e) =>
                    patchEdge(selectedEdge.id, (ed) => ({
                      ...ed,
                      inspect: { ...(ed.inspect ?? {}), tensorShape: e.target.value || undefined },
                    }))
                  }
                />
              </FieldRow>
              <FieldRow label="Notes">
                <textarea
                  rows={3}
                  className="field-input resize-y"
                  placeholder="Optional dataflow notes…"
                  value={selectedEdge.inspect?.notes ?? ''}
                  onChange={(e) =>
                    patchEdge(selectedEdge.id, (ed) => ({
                      ...ed,
                      inspect: { ...(ed.inspect ?? {}), notes: e.target.value || undefined },
                    }))
                  }
                />
              </FieldRow>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // Diagram-level settings (no node/edge selected)
  if (!selectedNode) {
    return (
      <aside className="flex w-80 shrink-0 flex-col border-l border-[#e7e5e0] bg-[#fbfaf8]">
        <div className="border-b border-[#e7e5e0] px-4 py-3">
          <div className="text-[13px] font-semibold text-[#1f2328]">Diagram Settings</div>
          <div className="mt-0.5 text-[11px] text-[#6b7280]">
            Click any module to inspect details or adjust parameters
          </div>
        </div>

        <div className="scroll-thin flex flex-1 flex-col gap-4 overflow-y-auto p-4">
          <FieldRow label="Title">
            <input
              className="field-input"
              value={document.meta.title}
              onChange={(e) =>
                void commitDocument({
                  ...document,
                  meta: { ...document.meta, title: e.target.value },
                })
              }
            />
          </FieldRow>

          <FieldRow label="Description">
            <textarea
              rows={2}
              className="field-input resize-y"
              placeholder="Short architecture summary…"
              value={document.meta.description ?? ''}
              onChange={(e) =>
                void commitDocument({
                  ...document,
                  meta: { ...document.meta, description: e.target.value || undefined },
                })
              }
            />
          </FieldRow>

          <div>
            <SectionLabel>Theme</SectionLabel>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(THEMES).map((t) => {
                const active = document.meta.theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() =>
                      void commitDocument(
                        {
                          ...document,
                          meta: { ...document.meta, theme: t.id as ThemeId, fontFamily: t.defaultFont },
                        },
                        { pushHistory: true, immediateSave: true },
                      )
                    }
                    className={`rounded-lg border p-2 text-left transition ${
                      active
                        ? 'border-[#3b6ea8] bg-[#e6eef7]/60'
                        : 'border-[#e7e5e0] bg-white hover:border-[#d1cfc9]'
                    }`}
                  >
                    <div className="truncate text-[11.5px] font-medium text-[#1f2328]">
                      {t.name.split(' (')[0]}
                    </div>
                    <div className="mt-1.5 flex gap-1">
                      {(['backbone', 'prompt', 'action', 'expert'] as const).map((r) => (
                        <span
                          key={r}
                          className="h-2.5 flex-1 rounded-[3px] border border-black/15"
                          style={{ background: t.roles[r].fill }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <FieldRow label="Flow Direction">
              <select
                className="field-input"
                value={document.meta.direction}
                onChange={(e) =>
                  void commitDocument(
                    {
                      ...document,
                      meta: { ...document.meta, direction: e.target.value as FlowDirection },
                    },
                    { pushHistory: true, immediateSave: true },
                  )
                }
              >
                <option value="BT">Bottom → Top (Paper)</option>
                <option value="TB">Top → Bottom</option>
                <option value="LR">Left → Right</option>
                <option value="RL">Right → Left</option>
              </select>
            </FieldRow>

            <FieldRow label="Typography">
              <select
                className="field-input"
                value={document.meta.fontFamily ?? theme.defaultFont}
                onChange={(e) =>
                  void commitDocument(
                    {
                      ...document,
                      meta: { ...document.meta, fontFamily: e.target.value as 'mono' | 'sans' },
                    },
                    { pushHistory: true, immediateSave: true },
                  )
                }
              >
                <option value="mono">Monospace</option>
                <option value="sans">Sans-serif</option>
              </select>
            </FieldRow>
          </div>

          {/* Stages Editor */}
          <div className="border-t border-[#e7e5e0] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <SectionLabel>Stages / Phase Columns</SectionLabel>
              <button
                className="flex items-center gap-0.5 text-[11px] font-medium text-[#3b6ea8] hover:underline"
                onClick={() => {
                  const idx = document.stages.length;
                  const id = `stage_${idx + 1}`;
                  void commitDocument(
                    {
                      ...document,
                      stages: [
                        ...document.stages,
                        {
                          id,
                          title: `Stage ${idx + 1}`,
                          order: idx,
                          divider: idx > 0 ? 'dashed' : 'none',
                        },
                      ],
                    },
                    { pushHistory: true, immediateSave: true },
                  );
                }}
              >
                <Plus size={12} />
                Add
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              {document.stages.map((st, idx) => (
                <div
                  key={st.id}
                  className="flex items-center gap-1.5 rounded-lg border border-[#e7e5e0] bg-white p-1.5"
                >
                  <input
                    className="field-input !bg-transparent !py-0.5 text-[11.5px]"
                    value={st.title ?? ''}
                    placeholder={st.id}
                    onChange={(e) =>
                      void commitDocument({
                        ...document,
                        stages: document.stages.map((s) =>
                          s.id === st.id ? { ...s, title: e.target.value } : s,
                        ),
                      })
                    }
                  />
                  {idx > 0 && (
                    <button
                      className="rounded px-1.5 py-0.5 font-mono text-[10px] text-[#6b7280] hover:bg-[#efede9]"
                      title="Toggle divider style"
                      onClick={() =>
                        void commitDocument(
                          {
                            ...document,
                            stages: document.stages.map((s) =>
                              s.id === st.id
                                ? {
                                    ...s,
                                    divider:
                                      s.divider === 'dashed'
                                        ? 'solid'
                                        : s.divider === 'solid'
                                          ? 'none'
                                          : 'dashed',
                                  }
                                : s,
                            ),
                          },
                          { pushHistory: true, immediateSave: true },
                        )
                      }
                    >
                      {st.divider}
                    </button>
                  )}
                  {document.stages.length > 1 && (
                    <button
                      className="icon-btn !h-6 !w-6 !text-[#9ca3af] hover:!text-red-600"
                      onClick={() =>
                        void commitDocument(
                          {
                            ...document,
                            stages: document.stages.filter((s) => s.id !== st.id),
                          },
                          { pushHistory: true, immediateSave: true },
                        )
                      }
                    >
                      <Trash2 size={11.5} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // Single Node Inspector (Reading + Macro Parameters + Theme Styling + Raw JSON)
  const macroDef =
    selectedNode.kind === 'macro' ? MACRO_CATALOG[selectedNode.macroType] : null;
  const currentParams: Record<string, unknown> =
    selectedNode.kind === 'macro' && macroDef
      ? { ...macroDef.defaultParams, ...(selectedNode.params ?? {}) }
      : {};
  const hasOffset =
    Boolean(selectedNode.layout?.dx) ||
    Boolean(selectedNode.layout?.dy) ||
    Boolean(selectedNode.layout?.pinned);

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-[#e7e5e0] bg-[#fbfaf8]">
      {/* Node Header */}
      <div className="border-b border-[#e7e5e0] px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-[#1f2328]">
              {selectedNode.label || macroDef?.displayName || selectedNode.id}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] text-[#6b7280]">
              <span className="rounded bg-[#efede9] px-1.5 py-0.5 text-[10px] text-[#4b5563]">
                {selectedNode.kind === 'macro' ? selectedNode.macroType : selectedNode.kind}
              </span>
              <span className="truncate">#{selectedNode.id}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              className="icon-btn"
              onClick={() => void duplicateSelection()}
              title="Duplicate (Cmd+D)"
            >
              <Copy size={13.5} />
            </button>
            <button
              className="icon-btn !text-red-600 hover:!bg-red-50"
              onClick={() => void deleteSelection()}
              title="Delete (Backspace)"
            >
              <Trash2 size={13.5} />
            </button>
          </div>
        </div>

        {/* Macro Collapse / Expand / Ungroup quick bar */}
        {selectedNode.kind === 'macro' && (
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              className="btn flex-1 justify-center !h-7 !text-[11.5px] font-medium"
              onClick={() => void toggleMacroExpand(selectedNode.id)}
            >
              {selectedNode.collapsed ? (
                <>
                  <ChevronsUpDown size={13} className="text-[#3b6ea8]" />
                  <span>Expand Internals</span>
                </>
              ) : (
                <>
                  <ChevronsDownUp size={13} className="text-[#3b6ea8]" />
                  <span>Collapse Overview</span>
                </>
              )}
            </button>
            <button
              className="btn !h-7 !px-2 !text-[11px]"
              onClick={() => void ungroupMacro(selectedNode.id)}
              title="Convert macro permanently into editable primitive blocks"
            >
              <Ungroup size={13} />
              <span>Ungroup</span>
            </button>
          </div>
        )}
      </div>

      {/* Inspector Tabs */}
      <div className="flex items-center gap-1 border-b border-[#e7e5e0] px-3 py-1.5">
        {(
          [
            { id: 'inspect', label: 'Inspect', icon: <BookOpen size={12} /> },
            { id: 'design', label: 'Style', icon: <Palette size={12} /> },
            { id: 'json', label: 'JSON', icon: <Code2 size={12} /> },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setInspectorTab(tab.id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1 text-[11.5px] font-medium transition ${
              inspectorTab === tab.id
                ? 'bg-white text-[#1f2328] shadow-xs ring-1 ring-[#e7e5e0]'
                : 'text-[#6b7280] hover:text-[#1f2328]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="scroll-thin flex-1 overflow-y-auto p-4">
        {inspectorTab === 'inspect' && (
          <div className="flex flex-col gap-4">
            {/* Core Content Fields */}
            <div className="flex flex-col gap-2.5">
              <FieldRow label="Label (supports $LaTeX$)">
                <input
                  className="field-input"
                  value={selectedNode.label ?? ''}
                  onChange={(e) =>
                    patchNode(selectedNode.id, (n) => ({
                      ...n,
                      label: e.target.value,
                    }))
                  }
                />
              </FieldRow>

              {selectedNode.kind !== 'operator' && (
                <FieldRow label="Subtitle / Params">
                  <input
                    className="field-input font-mono text-[11.5px]"
                    value={selectedNode.subtitle ?? ''}
                    placeholder="e.g. SigLIP (400M) + Gemma (2.6B)"
                    onChange={(e) =>
                      patchNode(selectedNode.id, (n) => ({
                        ...n,
                        subtitle: e.target.value || undefined,
                      }))
                    }
                  />
                </FieldRow>
              )}

              {/* Primitive-specific quick fields */}
              {selectedNode.kind === 'block' && (
                <div className="grid grid-cols-2 gap-2">
                  <FieldRow label="Corner Badge">
                    <input
                      className="field-input font-mono"
                      placeholder="e.g. 12×"
                      value={selectedNode.badge ?? ''}
                      onChange={(e) =>
                        patchNode(selectedNode.id, (n) =>
                          n.kind === 'block'
                            ? { ...n, badge: e.target.value || undefined }
                            : n,
                        )
                      }
                    />
                  </FieldRow>
                  <FieldRow label="Stack Depth">
                    <input
                      type="number"
                      min={1}
                      max={4}
                      className="field-input font-mono"
                      value={selectedNode.stackDepth ?? 1}
                      onChange={(e) =>
                        patchNode(
                          selectedNode.id,
                          (n) =>
                            n.kind === 'block'
                              ? { ...n, stackDepth: Math.max(1, Math.min(4, Number(e.target.value) || 1)) }
                              : n,
                          true,
                        )
                      }
                    />
                  </FieldRow>
                </div>
              )}

              {selectedNode.kind === 'operator' && (
                <div className="grid grid-cols-2 gap-2">
                  <FieldRow label="Symbol">
                    <input
                      className="field-input font-mono"
                      value={selectedNode.symbol}
                      onChange={(e) =>
                        patchNode(selectedNode.id, (n) =>
                          n.kind === 'operator' ? { ...n, symbol: e.target.value } : n,
                        )
                      }
                    />
                  </FieldRow>
                  <FieldRow label="Shape">
                    <select
                      className="field-input"
                      value={selectedNode.shape}
                      onChange={(e) =>
                        patchNode(
                          selectedNode.id,
                          (n) =>
                            n.kind === 'operator'
                              ? { ...n, shape: e.target.value as 'circle' | 'pill' }
                              : n,
                          true,
                        )
                      }
                    >
                      <option value="circle">Circle</option>
                      <option value="pill">Pill</option>
                    </select>
                  </FieldRow>
                </div>
              )}

              {selectedNode.kind === 'trapezoid' && (
                <div className="grid grid-cols-2 gap-2">
                  <FieldRow label="Taper Direction">
                    <select
                      className="field-input"
                      value={selectedNode.direction}
                      onChange={(e) =>
                        patchNode(
                          selectedNode.id,
                          (n) =>
                            n.kind === 'trapezoid'
                              ? { ...n, direction: e.target.value as 'up' | 'down' | 'left' | 'right' }
                              : n,
                          true,
                        )
                      }
                    >
                      <option value="up">Up (Encoder)</option>
                      <option value="down">Down (Decoder)</option>
                      <option value="right">Right</option>
                      <option value="left">Left</option>
                    </select>
                  </FieldRow>
                  <FieldRow label="Count">
                    <input
                      type="number"
                      min={1}
                      max={8}
                      className="field-input font-mono"
                      value={selectedNode.count ?? 1}
                      onChange={(e) =>
                        patchNode(
                          selectedNode.id,
                          (n) =>
                            n.kind === 'trapezoid'
                              ? { ...n, count: Math.max(1, Math.min(8, Number(e.target.value) || 1)) }
                              : n,
                          true,
                        )
                      }
                    />
                  </FieldRow>
                </div>
              )}

              {selectedNode.kind === 'token_strip' && (
                <>
                  <FieldRow label="Tokens (comma separated)">
                    <input
                      className="field-input font-mono"
                      placeholder="-1.7, 1.25, 3.14, 1.42"
                      value={(selectedNode.tokens ?? []).join(', ')}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        const tokens = raw
                          ? raw.split(',').map((s) => s.trim()).filter(Boolean)
                          : undefined;
                        patchNode(selectedNode.id, (n) =>
                          n.kind === 'token_strip' ? { ...n, tokens } : n,
                        );
                      }}
                    />
                  </FieldRow>
                  <div className="grid grid-cols-2 gap-2">
                    <FieldRow label="Rows">
                      <input
                        type="number"
                        min={1}
                        max={4}
                        className="field-input font-mono"
                        value={selectedNode.rows}
                        onChange={(e) =>
                          patchNode(selectedNode.id, (n) =>
                            n.kind === 'token_strip'
                              ? { ...n, rows: Math.max(1, Math.min(4, Number(e.target.value) || 1)) }
                              : n,
                          )
                        }
                      />
                    </FieldRow>
                    <FieldRow label="Slot Count">
                      <input
                        type="number"
                        min={2}
                        max={24}
                        className="field-input font-mono"
                        value={selectedNode.tokenCount}
                        onChange={(e) =>
                          patchNode(selectedNode.id, (n) =>
                            n.kind === 'token_strip'
                              ? { ...n, tokenCount: Math.max(2, Math.min(24, Number(e.target.value) || 8)) }
                              : n,
                          )
                        }
                      />
                    </FieldRow>
                  </div>
                </>
              )}

              {selectedNode.kind === 'matrix_grid' && (
                <div className="grid grid-cols-3 gap-2">
                  <FieldRow label="Mask Type">
                    <select
                      className="field-input !px-1.5"
                      value={selectedNode.matrixType}
                      onChange={(e) =>
                        patchNode(
                          selectedNode.id,
                          (n) =>
                            n.kind === 'matrix_grid'
                              ? { ...n, matrixType: e.target.value as typeof n.matrixType }
                              : n,
                          true,
                        )
                      }
                    >
                      <option value="causal">Causal</option>
                      <option value="bidirectional">Bi-Attn</option>
                      <option value="block_causal">Block</option>
                      <option value="diagonal">Diagonal</option>
                    </select>
                  </FieldRow>
                  <FieldRow label="Rows">
                    <input
                      type="number"
                      min={1}
                      max={16}
                      className="field-input font-mono"
                      value={selectedNode.rows}
                      onChange={(e) =>
                        patchNode(selectedNode.id, (n) =>
                          n.kind === 'matrix_grid'
                            ? { ...n, rows: Math.max(1, Math.min(16, Number(e.target.value) || 4)) }
                            : n,
                        )
                      }
                    />
                  </FieldRow>
                  <FieldRow label="Cols">
                    <input
                      type="number"
                      min={1}
                      max={16}
                      className="field-input font-mono"
                      value={selectedNode.cols}
                      onChange={(e) =>
                        patchNode(selectedNode.id, (n) =>
                          n.kind === 'matrix_grid'
                            ? { ...n, cols: Math.max(1, Math.min(16, Number(e.target.value) || 4)) }
                            : n,
                        )
                      }
                    />
                  </FieldRow>
                </div>
              )}

              {selectedNode.kind === 'pill_stack' && (
                <div className="rounded-lg border border-[#e7e5e0] bg-white p-2.5">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#1f2328]">
                      Pill Rows ({selectedNode.items.length})
                    </span>
                    <button
                      className="text-[11px] font-medium text-[#3b6ea8] hover:underline"
                      onClick={() =>
                        patchNode(
                          selectedNode.id,
                          (n) =>
                            n.kind === 'pill_stack'
                              ? {
                                  ...n,
                                  items: [
                                    ...n.items,
                                    { sideLabel: 'label', label: '"new item"', role: 'neutral' },
                                  ],
                                }
                              : n,
                          true,
                        )
                      }
                    >
                      + Add row
                    </button>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {selectedNode.items.map((item: PillStackItem, idx: number) => (
                      <div key={idx} className="flex items-center gap-1">
                        <input
                          className="field-input !py-1 !text-[11px]"
                          placeholder="side"
                          value={item.sideLabel ?? ''}
                          onChange={(e) =>
                            patchNode(selectedNode.id, (n) =>
                              n.kind === 'pill_stack'
                                ? {
                                    ...n,
                                    items: n.items.map((it, i) =>
                                      i === idx ? { ...it, sideLabel: e.target.value || undefined } : it,
                                    ),
                                  }
                                : n,
                            )
                          }
                        />
                        <input
                          className="field-input !py-1 font-mono !text-[11px]"
                          placeholder="pill text"
                          value={item.tokens ? item.tokens.join(', ') : (item.label ?? '')}
                          onChange={(e) =>
                            patchNode(selectedNode.id, (n) =>
                              n.kind === 'pill_stack'
                                ? {
                                    ...n,
                                    items: n.items.map((it, i) =>
                                      i === idx
                                        ? it.tokens
                                          ? {
                                              ...it,
                                              tokens: e.target.value
                                                .split(',')
                                                .map((x) => x.trim())
                                                .filter(Boolean),
                                            }
                                          : { ...it, label: e.target.value }
                                        : it,
                                    ),
                                  }
                                : n,
                            )
                          }
                        />
                        {selectedNode.items.length > 1 && (
                          <button
                            className="icon-btn !h-6 !w-6 shrink-0"
                            onClick={() =>
                              patchNode(
                                selectedNode.id,
                                (n) =>
                                  n.kind === 'pill_stack'
                                    ? { ...n, items: n.items.filter((_, i) => i !== idx) }
                                    : n,
                                true,
                              )
                            }
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedNode.kind === 'image' && (
                <div className="flex flex-col gap-2">
                  <FieldRow label="Asset Path">
                    <div className="flex gap-1.5">
                      <input
                        className="field-input font-mono text-[11px]"
                        value={selectedNode.src ?? ''}
                        placeholder="assets/camera.png"
                        onChange={(e) =>
                          patchNode(selectedNode.id, (n) =>
                            n.kind === 'image' ? { ...n, src: e.target.value || undefined } : n,
                          )
                        }
                      />
                      <button
                        className="btn shrink-0 !px-2"
                        onClick={() => fileInputRef.current?.click()}
                        title="Upload local image into assets/"
                      >
                        <Upload size={13} />
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void uploadAndAttachImage(f, selectedNode.id);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </FieldRow>
                </div>
              )}
            </div>

            {/* Dynamic Macro Parameter Controls */}
            {selectedNode.kind === 'macro' && macroDef && (
              <div className="rounded-xl border border-[#e7e5e0] bg-white p-3">
                <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#1f2328]">
                  <Sliders size={12.5} className="text-[#3b6ea8]" />
                  <span>{macroDef.displayName} Parameters</span>
                </div>
                <div className="flex flex-col gap-2.5">
                  {macroDef.paramSchema.map((field) => {
                    const val = currentParams[field.name];
                    const updateParam = (nextVal: unknown, immediate = true) => {
                      patchNode(
                        selectedNode.id,
                        (n) =>
                          n.kind === 'macro'
                            ? ({
                                ...n,
                                params: { ...(n.params ?? {}), [field.name]: nextVal },
                              } as MacroNode)
                            : n,
                        immediate,
                      );
                    };

                    if (field.type === 'boolean') {
                      return (
                        <label
                          key={field.name}
                          className="flex cursor-pointer items-center justify-between gap-2 text-[11.5px] text-[#1f2328]"
                        >
                          <span>{field.label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) => updateParam(e.target.checked, true)}
                            className="h-3.5 w-3.5 accent-[#3b6ea8]"
                          />
                        </label>
                      );
                    }

                    if (field.type === 'enum' && field.options) {
                      return (
                        <FieldRow key={field.name} label={field.label}>
                          <select
                            className="field-input"
                            value={String(val ?? field.defaultValue)}
                            onChange={(e) => updateParam(e.target.value, true)}
                          >
                            {field.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </FieldRow>
                      );
                    }

                    if (field.type === 'number') {
                      return (
                        <FieldRow key={field.name} label={field.label}>
                          <input
                            type="number"
                            min={field.min}
                            max={field.max}
                            step={field.max && field.max <= 1 ? 0.05 : 1}
                            className="field-input font-mono"
                            value={Number(val ?? field.defaultValue)}
                            onChange={(e) => updateParam(Number(e.target.value), false)}
                          />
                        </FieldRow>
                      );
                    }

                    return (
                      <FieldRow key={field.name} label={field.label}>
                        <input
                          className="field-input font-mono"
                          value={String(val ?? field.defaultValue ?? '')}
                          onChange={(e) => updateParam(e.target.value, false)}
                        />
                      </FieldRow>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Study / Reading Metadata Card */}
            <div className="border-t border-[#e7e5e0] pt-3">
              <SectionLabel>Model Study Details</SectionLabel>
              <div className="flex flex-col gap-2.5">
                <FieldRow label="Tensor Shape">
                  <input
                    className="field-input font-mono text-[11.5px]"
                    placeholder="e.g. [B, T, 2048]"
                    value={selectedNode.inspect?.tensorShape ?? ''}
                    onChange={(e) =>
                      patchNode(selectedNode.id, (n) => ({
                        ...n,
                        inspect: {
                          ...(n.inspect ?? {}),
                          tensorShape: e.target.value || undefined,
                        },
                      }))
                    }
                  />
                </FieldRow>

                <FieldRow label="Parameters Summary">
                  <input
                    className="field-input font-mono text-[11.5px]"
                    placeholder="e.g. 300M · 18 layers · 8 heads"
                    value={selectedNode.inspect?.paramsSummary ?? ''}
                    onChange={(e) =>
                      patchNode(selectedNode.id, (n) => ({
                        ...n,
                        inspect: {
                          ...(n.inspect ?? {}),
                          paramsSummary: e.target.value || undefined,
                        },
                      }))
                    }
                  />
                </FieldRow>

                <FieldRow label="Source Code Reference">
                  <div className="relative">
                    <FileCode
                      size={12}
                      className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#9ca3af]"
                    />
                    <input
                      className="field-input !pl-6.5 font-mono text-[11px]"
                      placeholder="src/models/vla.py:L82-L154"
                      value={selectedNode.inspect?.sourceRef ?? ''}
                      onChange={(e) =>
                        patchNode(selectedNode.id, (n) => ({
                          ...n,
                          inspect: {
                            ...(n.inspect ?? {}),
                            sourceRef: e.target.value || undefined,
                          },
                        }))
                      }
                    />
                  </div>
                </FieldRow>

                {/* Hyperparameters key-value chips */}
                <div>
                  <div className="mb-1 text-[11px] font-medium text-[#4b5563]">
                    Hyperparameters
                  </div>
                  {selectedNode.inspect?.hyperparameters &&
                    Object.keys(selectedNode.inspect.hyperparameters).length > 0 && (
                      <div className="mb-1.5 flex flex-wrap gap-1">
                        {Object.entries(selectedNode.inspect.hyperparameters).map(([k, v]) => (
                          <span
                            key={k}
                            className="inline-flex items-center gap-1 rounded-md border border-[#e7e5e0] bg-white px-1.5 py-0.5 font-mono text-[10.5px] text-[#1f2328]"
                          >
                            <span className="text-[#6b7280]">{k}:</span>
                            <span>{String(v)}</span>
                            <button
                              className="ml-0.5 text-[#9ca3af] hover:text-red-600"
                              onClick={() =>
                                patchNode(
                                  selectedNode.id,
                                  (n) => {
                                    const hp = { ...(n.inspect?.hyperparameters ?? {}) };
                                    delete hp[k];
                                    return {
                                      ...n,
                                      inspect: {
                                        ...(n.inspect ?? {}),
                                        hyperparameters: Object.keys(hp).length > 0 ? hp : undefined,
                                      },
                                    };
                                  },
                                  true,
                                )
                              }
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  <div className="flex items-center gap-1">
                    <input
                      className="field-input !py-1 font-mono !text-[11px]"
                      placeholder="key"
                      value={newHpKey}
                      onChange={(e) => setNewHpKey(e.target.value)}
                    />
                    <input
                      className="field-input !py-1 font-mono !text-[11px]"
                      placeholder="value"
                      value={newHpVal}
                      onChange={(e) => setNewHpVal(e.target.value)}
                    />
                    <button
                      className="btn !h-7 !px-2 shrink-0"
                      onClick={() => {
                        const k = newHpKey.trim();
                        const vRaw = newHpVal.trim();
                        if (!k || !vRaw) return;
                        const parsed =
                          vRaw === 'true'
                            ? true
                            : vRaw === 'false'
                              ? false
                              : !Number.isNaN(Number(vRaw))
                                ? Number(vRaw)
                                : vRaw;
                        patchNode(
                          selectedNode.id,
                          (n) => ({
                            ...n,
                            inspect: {
                              ...(n.inspect ?? {}),
                              hyperparameters: {
                                ...(n.inspect?.hyperparameters ?? {}),
                                [k]: parsed,
                              },
                            },
                          }),
                          true,
                        );
                        setNewHpKey('');
                        setNewHpVal('');
                      }}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>

                <FieldRow label="Personal Notes">
                  <textarea
                    rows={4}
                    className="field-input resize-y leading-relaxed"
                    placeholder="Capture intuition, paper equation notes, or training details…"
                    value={selectedNode.inspect?.notes ?? ''}
                    onChange={(e) =>
                      patchNode(selectedNode.id, (n) => ({
                        ...n,
                        inspect: {
                          ...(n.inspect ?? {}),
                          notes: e.target.value || undefined,
                        },
                      }))
                    }
                  />
                </FieldRow>
              </div>
            </div>
          </div>
        )}

        {inspectorTab === 'design' && (
          <div className="flex flex-col gap-4">
            {/* Semantic Role Swatches */}
            <div>
              <SectionLabel>Semantic Role ({theme.name.split(' ')[0]})</SectionLabel>
              <div className="grid grid-cols-3 gap-1.5">
                {SEMANTIC_ROLES.map((role) => {
                  const pal = theme.roles[role];
                  const active = selectedNode.role === role;
                  return (
                    <button
                      key={role}
                      onClick={() =>
                        patchNode(
                          selectedNode.id,
                          (n) => ({ ...n, role }),
                          true,
                        )
                      }
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] transition ${
                        active
                          ? 'border-[#3b6ea8] bg-[#e6eef7]/60 font-medium text-[#1f2328]'
                          : 'border-[#e7e5e0] bg-white text-[#4b5563] hover:border-[#d1cfc9]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-[4px] border border-black/25"
                        style={{ background: pal.fill }}
                      />
                      <span className="truncate">{role}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Local Style Escape Hatch */}
            <div className="rounded-xl border border-[#e7e5e0] bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#1f2328]">
                  Local Override
                </span>
                {selectedNode.style && (
                  <button
                    className="text-[10.5px] text-[#3b6ea8] hover:underline"
                    onClick={() =>
                      patchNode(
                        selectedNode.id,
                        (n) => ({ ...n, style: undefined }),
                        true,
                      )
                    }
                  >
                    Reset to theme
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2.5">
                <label className="flex cursor-pointer items-center justify-between text-[11.5px]">
                  <span>Dashed border</span>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedNode.style?.dashed)}
                    onChange={(e) =>
                      patchNode(
                        selectedNode.id,
                        (n) => ({
                          ...n,
                          style: { ...(n.style ?? {}), dashed: e.target.checked },
                        }),
                        true,
                      )
                    }
                    className="h-3.5 w-3.5 accent-[#3b6ea8]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <FieldRow label="Custom Fill">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        className="h-6 w-7 cursor-pointer rounded border border-[#e7e5e0] bg-transparent p-0"
                        value={
                          selectedNode.style?.fill ??
                          theme.roles[selectedNode.role ?? 'neutral'].fill
                        }
                        onChange={(e) =>
                          patchNode(selectedNode.id, (n) => ({
                            ...n,
                            style: { ...(n.style ?? {}), fill: e.target.value },
                          }))
                        }
                      />
                      <span className="font-mono text-[10.5px] text-[#6b7280]">
                        {selectedNode.style?.fill ?? 'theme'}
                      </span>
                    </div>
                  </FieldRow>

                  <FieldRow label="Font Size">
                    <input
                      type="number"
                      min={8}
                      max={24}
                      step={0.5}
                      className="field-input font-mono"
                      placeholder="12.5"
                      value={selectedNode.style?.fontSize ?? ''}
                      onChange={(e) =>
                        patchNode(selectedNode.id, (n) => ({
                          ...n,
                          style: {
                            ...(n.style ?? {}),
                            fontSize: e.target.value ? Number(e.target.value) : undefined,
                          },
                        }))
                      }
                    />
                  </FieldRow>
                </div>
              </div>
            </div>

            {/* Stage & Geometry */}
            <div className="flex flex-col gap-2.5">
              <SectionLabel>Layout & Geometry</SectionLabel>

              {document.stages.length > 0 && (
                <FieldRow label="Stage">
                  <select
                    className="field-input"
                    value={selectedNode.stage ?? document.stages[0].id}
                    onChange={(e) =>
                      patchNode(
                        selectedNode.id,
                        (n) => ({ ...n, stage: e.target.value }),
                        true,
                      )
                    }
                  >
                    {document.stages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title || s.id}
                      </option>
                    ))}
                  </select>
                </FieldRow>
              )}

              <div className="grid grid-cols-2 gap-2">
                <FieldRow label="Width (px)">
                  <input
                    type="number"
                    step={4}
                    className="field-input font-mono"
                    placeholder="auto"
                    value={selectedNode.layout?.width ?? ''}
                    onChange={(e) =>
                      patchNode(selectedNode.id, (n) => ({
                        ...n,
                        layout: {
                          ...(n.layout ?? {}),
                          width: e.target.value ? Math.max(40, Number(e.target.value)) : undefined,
                        },
                      }))
                    }
                  />
                </FieldRow>
                <FieldRow label="Height (px)">
                  <input
                    type="number"
                    step={4}
                    className="field-input font-mono"
                    placeholder="auto"
                    value={selectedNode.layout?.height ?? ''}
                    onChange={(e) =>
                      patchNode(selectedNode.id, (n) => ({
                        ...n,
                        layout: {
                          ...(n.layout ?? {}),
                          height: e.target.value ? Math.max(24, Number(e.target.value)) : undefined,
                        },
                      }))
                    }
                  />
                </FieldRow>
              </div>

              {hasOffset && (
                <div className="flex items-center justify-between rounded-lg border border-[#e7e5e0] bg-white px-2.5 py-2 text-[11px]">
                  <span className="font-mono text-[#6b7280]">
                    {selectedNode.layout?.pinned
                      ? `pinned (${selectedNode.layout.x}, ${selectedNode.layout.y})`
                      : `nudge (${selectedNode.layout?.dx ?? 0}, ${selectedNode.layout?.dy ?? 0})`}
                  </span>
                  <button
                    className="flex items-center gap-1 font-medium text-[#3b6ea8] hover:underline"
                    onClick={() => void tidyLayout([selectedNode.id])}
                  >
                    <RotateCcw size={11} />
                    Reset
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {inspectorTab === 'json' && (
          <div className="flex h-full flex-col gap-2">
            <div className="text-[11px] text-[#6b7280]">
              Direct schema snippet for <code className="font-mono">{selectedNode.id}</code>
            </div>
            <textarea
              className="field-input flex-1 resize-none font-mono text-[11px] leading-relaxed"
              rows={20}
              value={jsonDraft}
              onChange={(e) => {
                setJsonDraft(e.target.value);
                setJsonError(null);
              }}
            />
            {jsonError && (
              <div className="rounded-md bg-red-50 px-2 py-1 text-[11px] text-red-700">
                {jsonError}
              </div>
            )}
            <button
              className="btn btn-primary justify-center"
              onClick={() => {
                try {
                  const parsed = JSON.parse(jsonDraft) as DiagramNode;
                  patchNode(selectedNode.id, () => parsed, true);
                  showToast('Applied node JSON', 'success');
                } catch (err) {
                  setJsonError(err instanceof Error ? err.message : 'Invalid JSON');
                }
              }}
            >
              Apply JSON
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
