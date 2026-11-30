import React, { useMemo, useState } from 'react';
import {
  Blocks,
  Box,
  CircleDot,
  Cpu,
  FileCode2,
  FolderOpen,
  Grid3x3,
  Group,
  Image as ImageIcon,
  Images,
  Layers,
  List,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  StretchHorizontal,
  Triangle,
  Type,
} from 'lucide-react';
import { THEMES, type DiagramNode, type MacroType, type ThemeId } from '@magictable/schema';
import { useEditorStore } from '../store';

interface LeftSidebarProps {
  onOpenNewModal: () => void;
}

const PRIMITIVE_META: Array<{
  kind: DiagramNode['kind'];
  label: string;
  icon: React.ReactNode;
}> = [
  { kind: 'block', label: 'Block', icon: <Box size={13} /> },
  { kind: 'trapezoid', label: 'Encoder', icon: <Triangle size={13} /> },
  { kind: 'token_strip', label: 'Token Strip', icon: <StretchHorizontal size={13} /> },
  { kind: 'pill_stack', label: 'Pill Stack', icon: <List size={13} /> },
  { kind: 'matrix_grid', label: 'Mask / Grid', icon: <Grid3x3 size={13} /> },
  { kind: 'operator', label: 'Operator', icon: <CircleDot size={13} /> },
  { kind: 'image', label: 'Image', icon: <ImageIcon size={13} /> },
  { kind: 'image_strip', label: 'Image Row', icon: <Images size={13} /> },
  { kind: 'group', label: 'Group Box', icon: <Group size={13} /> },
  { kind: 'label', label: 'Math Label', icon: <Type size={13} /> },
];

const CATEGORY_LABELS: Record<string, string> = {
  'llm-vla': 'LLM / VLM / VLA',
  'vision-backbone': 'Vision & Backbones',
  'diffusion-gen': 'Diffusion & Flow',
};

export const LeftSidebar: React.FC<LeftSidebarProps> = ({ onOpenNewModal }) => {
  const leftTab = useEditorStore((s) => s.leftTab);
  const setLeftTab = useEditorStore((s) => s.setLeftTab);
  const files = useEditorStore((s) => s.files);
  const activePath = useEditorStore((s) => s.activePath);
  const catalog = useEditorStore((s) => s.catalog);
  const document = useEditorStore((s) => s.document);

  const openDiagram = useEditorStore((s) => s.openDiagram);
  const refreshFiles = useEditorStore((s) => s.refreshFiles);
  const addNode = useEditorStore((s) => s.addNode);

  const [query, setQuery] = useState('');

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) =>
        f.title.toLowerCase().includes(q) ||
        f.path.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q),
    );
  }, [files, query]);

  const filteredPrimitives = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRIMITIVE_META;
    return PRIMITIVE_META.filter(
      (p) => p.label.toLowerCase().includes(q) || p.kind.toLowerCase().includes(q),
    );
  }, [query]);

  const groupedMacros = useMemo(() => {
    const macros = catalog?.macros ?? [];
    const q = query.trim().toLowerCase();
    const filtered = q
      ? macros.filter(
          (m) =>
            m.displayName.toLowerCase().includes(q) ||
            m.macroType.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q),
        )
      : macros;

    const groups: Record<string, typeof filtered> = {
      'llm-vla': [],
      'vision-backbone': [],
      'diffusion-gen': [],
    };
    for (const m of filtered) {
      if (!groups[m.category]) groups[m.category] = [];
      groups[m.category].push(m);
    }
    return groups;
  }, [catalog, query]);

  const startDragItem = (
    e: React.DragEvent,
    kind: DiagramNode['kind'],
    macroType?: MacroType,
  ) => {
    e.dataTransfer.setData(
      'application/x-magictable-item',
      JSON.stringify({ kind, macroType }),
    );
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-[#e7e5e0] bg-[#fbfaf8]">
      {/* Segmented Switcher */}
      <div className="flex items-center gap-1 border-b border-[#e7e5e0] p-2">
        <button
          onClick={() => {
            setLeftTab('files');
            setQuery('');
          }}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12px] font-medium transition ${
            leftTab === 'files'
              ? 'bg-white text-[#1f2328] shadow-xs ring-1 ring-[#e7e5e0]'
              : 'text-[#6b7280] hover:text-[#1f2328]'
          }`}
        >
          <FolderOpen size={13} />
          <span>Files</span>
        </button>
        <button
          onClick={() => {
            setLeftTab('components');
            setQuery('');
          }}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12px] font-medium transition ${
            leftTab === 'components'
              ? 'bg-white text-[#1f2328] shadow-xs ring-1 ring-[#e7e5e0]'
              : 'text-[#6b7280] hover:text-[#1f2328]'
          }`}
        >
          <Blocks size={13} />
          <span>Components</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-1.5 border-b border-[#e7e5e0] px-2.5 py-2">
        <div className="relative flex-1">
          <Search
            size={12}
            className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#9ca3af]"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={leftTab === 'files' ? 'Filter *.mt.json…' : 'Search blocks & macros…'}
            className="field-input !py-1 !pl-6.5 !text-[11.5px]"
          />
        </div>
        {leftTab === 'files' && (
          <>
            <button
              className="icon-btn !h-7 !w-7 shrink-0"
              onClick={() => void refreshFiles()}
              title="Refresh file list"
            >
              <RefreshCw size={12.5} />
            </button>
            <button
              className="btn btn-primary !h-7 !px-2 shrink-0"
              onClick={onOpenNewModal}
              title="New model diagram"
            >
              <Plus size={13} />
            </button>
          </>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="scroll-thin flex-1 overflow-y-auto p-2">
        {leftTab === 'files' ? (
          <div className="flex flex-col gap-1">
            {filteredFiles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#e7e5e0] p-4 text-center text-[11.5px] text-[#6b7280]">
                No <code className="font-mono">*.mt.json</code> diagrams found.
                <button
                  onClick={onOpenNewModal}
                  className="mt-2 block w-full rounded-md bg-[#1f2328] py-1.5 text-[11.5px] font-medium text-white"
                >
                  + New Diagram
                </button>
              </div>
            ) : (
              filteredFiles.map((f) => {
                const isActive = f.path === activePath;
                const theme = THEMES[(f.theme as ThemeId) ?? 'academic-pastel'] ?? THEMES['academic-pastel'];
                return (
                  <button
                    key={f.path}
                    onClick={() => void openDiagram(f.path)}
                    className={`group flex w-full flex-col gap-0.5 rounded-lg border px-2.5 py-2 text-left transition ${
                      isActive
                        ? 'border-[#bfd5ec] bg-[#e6eef7]/70'
                        : 'border-transparent hover:border-[#e7e5e0] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-[12px] font-medium text-[#1f2328]">
                        {f.title}
                      </span>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full border border-black/15"
                        style={{ background: theme.roles.backbone.fill }}
                        title={theme.name}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 font-mono text-[10.5px] text-[#6b7280]">
                      <span className="flex min-w-0 items-center gap-1 truncate">
                        <FileCode2 size={10.5} className="shrink-0 opacity-60" />
                        <span className="truncate">{f.path}</span>
                      </span>
                      <span className="shrink-0 text-[#9ca3af]">{f.nodeCount}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4 pb-6">
            {!document && (
              <div className="rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                Open or create a diagram first to add components.
              </div>
            )}

            {/* Primitives Grid */}
            {filteredPrimitives.length > 0 && (
              <div>
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                    Paper Primitives
                  </span>
                  <span className="text-[10px] text-[#9ca3af]">click or drag</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {filteredPrimitives.map((p) => (
                    <button
                      key={p.kind}
                      disabled={!document}
                      draggable={Boolean(document)}
                      onDragStart={(e) => startDragItem(e, p.kind)}
                      onClick={() => void addNode(p.kind)}
                      className="flex items-center gap-1.5 rounded-lg border border-[#e7e5e0] bg-white px-2 py-1.5 text-left text-[11.5px] text-[#1f2328] transition hover:border-[#3b6ea8]/50 hover:bg-[#e6eef7]/40 active:scale-[0.99] disabled:opacity-40"
                    >
                      <span className="text-[#4b5563]">{p.icon}</span>
                      <span className="truncate">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Parametric Model Macros grouped by domain */}
            {(['llm-vla', 'vision-backbone', 'diffusion-gen'] as const).map((cat) => {
              const items = groupedMacros[cat] ?? [];
              if (items.length === 0) return null;
              const CatIcon =
                cat === 'llm-vla' ? Cpu : cat === 'vision-backbone' ? Layers : Sparkles;
              return (
                <div key={cat}>
                  <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                    <CatIcon size={11} />
                    <span>{CATEGORY_LABELS[cat]}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {items.map((m) => {
                      const theme =
                        THEMES[document?.meta.theme ?? 'academic-pastel'] ??
                        THEMES['academic-pastel'];
                      const swatch = theme.roles[m.defaultRole]?.fill ?? '#A6CDE0';
                      return (
                        <button
                          key={m.macroType}
                          disabled={!document}
                          draggable={Boolean(document)}
                          onDragStart={(e) => startDragItem(e, 'macro', m.macroType)}
                          onClick={() => void addNode('macro', { macroType: m.macroType })}
                          title={m.description}
                          className="group flex items-start gap-2 rounded-lg border border-[#e7e5e0] bg-white px-2.5 py-2 text-left transition hover:border-[#3b6ea8]/60 hover:bg-[#e6eef7]/35 disabled:opacity-40"
                        >
                          <span
                            className="mt-0.5 h-3 w-3 shrink-0 rounded-[4px] border border-black/25"
                            style={{ background: swatch }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11.5px] font-medium text-[#1f2328]">
                              {m.displayName}
                            </div>
                            <div className="truncate font-mono text-[10px] text-[#6b7280]">
                              {m.paramSchema.slice(0, 2).map((p) => p.label).join(' · ')}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
