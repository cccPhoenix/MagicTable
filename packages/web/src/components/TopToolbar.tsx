import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Grid,
  Palette,
  PanelLeft,
  PanelRight,
  Redo2,
  Sparkles,
  SquarePlus,
  Undo2,
} from 'lucide-react';
import { THEMES, type ThemeId } from '@magictable/schema';
import { fetchExportBlob, getExportUrl } from '../api';
import { useEditorStore } from '../store';

export const TopToolbar: React.FC = () => {
  const document = useEditorStore((s) => s.document);
  const activePath = useEditorStore((s) => s.activePath);
  const layout = useEditorStore((s) => s.layout);
  const saving = useEditorStore((s) => s.saving);
  const wsStatus = useEditorStore((s) => s.wsStatus);
  const pastLen = useEditorStore((s) => s.past.length);
  const futureLen = useEditorStore((s) => s.future.length);
  const showGrid = useEditorStore((s) => s.showGrid);
  const showMacroIndicators = useEditorStore((s) => s.showMacroIndicators);
  const leftSidebarOpen = useEditorStore((s) => s.leftSidebarOpen);
  const rightSidebarOpen = useEditorStore((s) => s.rightSidebarOpen);

  const commitDocument = useEditorStore((s) => s.commitDocument);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const tidyLayout = useEditorStore((s) => s.tidyLayout);
  const setShowGrid = useEditorStore((s) => s.setShowGrid);
  const setShowMacroIndicators = useEditorStore((s) => s.setShowMacroIndicators);
  const toggleLeftSidebar = useEditorStore((s) => s.toggleLeftSidebar);
  const toggleRightSidebar = useEditorStore((s) => s.toggleRightSidebar);
  const highlightNodes = useEditorStore((s) => s.highlightNodes);
  const selectNodes = useEditorStore((s) => s.selectNodes);
  const showToast = useEditorStore((s) => s.showToast);

  const [openMenu, setOpenMenu] = useState<'theme' | 'diag' | 'export' | null>(null);
  const [titleDraft, setTitleDraft] = useState(document?.meta.title ?? '');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTitleDraft(document?.meta.title ?? '');
  }, [document?.meta.title]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onDocClick);
    return () => window.removeEventListener('mousedown', onDocClick);
  }, []);

  const commitTitle = () => {
    if (!document) return;
    const trimmed = titleDraft.trim() || 'Untitled Model Architecture';
    if (trimmed === document.meta.title) return;
    void commitDocument({ ...document, meta: { ...document.meta, title: trimmed } });
  };

  const changeTheme = (themeId: ThemeId) => {
    if (!document) return;
    const t = THEMES[themeId];
    void commitDocument(
      {
        ...document,
        meta: { ...document.meta, theme: themeId, fontFamily: t.defaultFont },
      },
      { pushHistory: true, immediateSave: true },
    );
    setOpenMenu(null);
  };

  const copyPng = async () => {
    if (!activePath) return;
    try {
      const blob = await fetchExportBlob(activePath, 'png', 2, false);
      if (navigator.clipboard && 'write' in navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('Copied 2× PNG to clipboard', 'success');
      } else {
        // Fallback: trigger download
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        a.href = url;
        a.download = activePath.replace(/\.mt\.json$/, '.png');
        a.click();
        URL.revokeObjectURL(url);
        showToast('Clipboard unavailable — downloaded PNG instead', 'info');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Copy failed', 'error');
    }
  };

  const copySvg = async () => {
    if (!activePath) return;
    try {
      const blob = await fetchExportBlob(activePath, 'svg', 2, false);
      const text = await blob.text();
      await navigator.clipboard.writeText(text);
      showToast('Copied clean SVG markup to clipboard', 'success');
      setOpenMenu(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Copy SVG failed', 'error');
    }
  };

  const triggerDownload = (format: 'svg' | 'png', scale = 2, transparent = false) => {
    if (!activePath) return;
    const a = window.document.createElement('a');
    a.href = getExportUrl(activePath, format, scale, transparent);
    a.download = activePath.split('/').pop()!.replace(/\.mt\.json$/, `.${format}`);
    a.click();
    setOpenMenu(null);
    showToast(`Exported ${format.toUpperCase()}`, 'success');
  };

  const diagnostics = layout?.diagnostics ?? [];
  const activeTheme = THEMES[document?.meta.theme ?? 'academic-pastel'];

  return (
    <header
      ref={menuRef}
      className="z-20 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#e7e5e0] bg-[#fbfaf8] px-3.5"
    >
      {/* Left: Sidebar Toggle, Brand & Editable Title */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          className={`icon-btn shrink-0 ${leftSidebarOpen ? '!bg-[#efede9] !text-[#1f2328]' : ''}`}
          onClick={toggleLeftSidebar}
          title={leftSidebarOpen ? 'Hide left sidebar (Cmd+[)' : 'Show left sidebar (Cmd+[)'}
          aria-label="Toggle left sidebar"
        >
          <PanelLeft size={15} />
        </button>

        <div className="flex shrink-0 items-center gap-2 pr-1">
          <svg width="20" height="20" viewBox="0 0 32 32" className="shrink-0">
            <rect x="3" y="8" width="26" height="16" rx="4.5" fill="#A6CDE0" stroke="#1F2328" strokeWidth="2.2" />
            <rect x="1" y="12.5" width="30" height="7" rx="2.5" fill="#FFFFFF" stroke="#1F2328" strokeWidth="2.2" />
          </svg>
          <span className="hidden text-[13px] font-semibold tracking-tight text-[#1f2328] sm:inline">
            MagicTable
          </span>
        </div>

        <div className="h-4 w-px shrink-0 bg-[#e7e5e0]" />

        {document ? (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <input
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
              aria-label="Diagram title"
              className="w-full min-w-[80px] max-w-[240px] truncate rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[13px] font-medium text-[#1f2328] outline-none hover:bg-[#efede9] focus:border-[#3b6ea8] focus:bg-white"
            />
            <span className="hidden truncate font-mono text-[10.5px] text-[#9ca3af] xl:inline">
              {saving ? 'saving…' : activePath}
            </span>
          </div>
        ) : (
          <span className="truncate text-xs text-[#6b7280]">No file open</span>
        )}
      </div>

      {/* Center: Canvas Actions */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          className="icon-btn"
          disabled={pastLen === 0}
          onClick={() => void undo()}
          title="Undo (Cmd+Z)"
        >
          <Undo2 size={15} />
        </button>
        <button
          className="icon-btn"
          disabled={futureLen === 0}
          onClick={() => void redo()}
          title="Redo (Cmd+Shift+Z)"
        >
          <Redo2 size={15} />
        </button>

        <div className="mx-1 h-4 w-px bg-[#e7e5e0]" />

        <button
          className="btn !h-7 !px-2.5 text-[11.5px]"
          disabled={!document}
          onClick={() => void tidyLayout()}
          title="Reset manual nudges and re-run clean auto-layout"
        >
          <Sparkles size={13} className="text-[#3b6ea8]" />
          <span>Tidy</span>
        </button>

        <button
          className={`icon-btn ${showGrid ? '!bg-[#efede9] !text-[#1f2328]' : ''}`}
          onClick={() => setShowGrid(!showGrid)}
          title="Toggle dot grid"
        >
          <Grid size={14} />
        </button>

        <button
          className={`icon-btn ${showMacroIndicators ? '!bg-[#efede9] !text-[#1f2328]' : ''}`}
          onClick={() => void setShowMacroIndicators(!showMacroIndicators)}
          title="Toggle macro expand/collapse badges"
        >
          <SquarePlus size={14} />
        </button>
      </div>

      {/* Right: Theme, Diagnostics, Live Sync, Export */}
      <div className="relative flex items-center gap-1.5">
        {/* Theme Picker */}
        <div className="relative">
          <button
            className="btn !h-7 !px-2.5 text-[11.5px]"
            disabled={!document}
            onClick={() => setOpenMenu(openMenu === 'theme' ? null : 'theme')}
          >
            <Palette size={13} className="text-[#6b7280]" />
            <span className="hidden md:inline">{activeTheme.name.split(' ')[0]}</span>
            <span className="flex items-center gap-0.5">
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/20"
                style={{ background: activeTheme.roles.backbone.fill }}
              />
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/20"
                style={{ background: activeTheme.roles.prompt.fill }}
              />
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/20"
                style={{ background: activeTheme.roles.action.fill }}
              />
            </span>
          </button>

          {openMenu === 'theme' && (
            <div className="pop-in absolute right-0 top-9 z-40 w-64 rounded-xl border border-[#e7e5e0] bg-white p-1.5 shadow-lg">
              <div className="px-2 py-1 text-[10.5px] font-medium uppercase tracking-wider text-[#9ca3af]">
                Academic Themes
              </div>
              {Object.values(THEMES).map((t) => {
                const active = document?.meta.theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => changeTheme(t.id)}
                    className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                      active ? 'bg-[#e6eef7]' : 'hover:bg-[#f5f4f1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#1f2328]">
                        {t.name}
                        {active && <Check size={12} className="text-[#3b6ea8]" />}
                      </div>
                      <div className="mt-1 flex items-center gap-1">
                        {(['backbone', 'prompt', 'action', 'expert', 'caption'] as const).map((r) => (
                          <span
                            key={r}
                            className="h-3 w-4 rounded-[3px] border border-black/20"
                            style={{ background: t.roles[r].fill }}
                          />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Diagnostics Pill */}
        <div className="relative">
          <button
            className={`btn !h-7 !px-2 text-[11.5px] ${
              diagnostics.length > 0
                ? '!border-amber-300 !bg-amber-50 !text-amber-800'
                : '!text-[#4b5563]'
            }`}
            disabled={!layout}
            onClick={() => setOpenMenu(openMenu === 'diag' ? null : 'diag')}
            title="Layout overlap & label clipping diagnostics"
          >
            {diagnostics.length === 0 ? (
              <CheckCircle2 size={13} className="text-emerald-600" />
            ) : (
              <AlertTriangle size={13} className="text-amber-600" />
            )}
            <span className="font-mono text-[11px]">{diagnostics.length}</span>
          </button>

          {openMenu === 'diag' && (
            <div className="pop-in absolute right-0 top-9 z-40 w-72 rounded-xl border border-[#e7e5e0] bg-white p-2 shadow-lg">
              <div className="flex items-center justify-between px-1.5 pb-1.5">
                <span className="text-[11px] font-semibold text-[#1f2328]">
                  Layout Diagnostics
                </span>
                {diagnostics.length > 0 && (
                  <button
                    className="text-[11px] text-[#3b6ea8] hover:underline"
                    onClick={() => {
                      highlightNodes([]);
                      setOpenMenu(null);
                    }}
                  >
                    Clear highlight
                  </button>
                )}
              </div>
              {diagnostics.length === 0 ? (
                <div className="rounded-lg bg-emerald-50/70 px-2.5 py-2 text-[11.5px] text-emerald-800">
                  Clean layout — zero overlaps or clipped labels detected.
                </div>
              ) : (
                <div className="flex max-h-60 flex-col gap-1 overflow-y-auto">
                  {diagnostics.map((d, idx) => (
                    <button
                      key={idx}
                      onMouseEnter={() => highlightNodes(d.nodeIds ?? [])}
                      onMouseLeave={() => highlightNodes([])}
                      onClick={() => {
                        if (d.nodeIds && d.nodeIds.length > 0) {
                          selectNodes(d.nodeIds);
                          highlightNodes(d.nodeIds);
                        }
                        setOpenMenu(null);
                      }}
                      className="rounded-lg border border-amber-200/80 bg-amber-50/50 px-2.5 py-1.5 text-left text-[11px] text-[#1f2328] hover:bg-amber-100/60"
                    >
                      <div className="font-mono text-[10px] font-semibold text-amber-800">
                        {d.code}
                      </div>
                      <div className="text-[#4b5563]">{d.message}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live WebSocket Sync Badge */}
        <div
          className="hidden items-center gap-1.5 rounded-full border border-[#e7e5e0] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#4b5563] sm:flex"
          title="WebSocket live sync with MCP Server & local *.mt.json files"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              wsStatus === 'live'
                ? 'bg-emerald-500'
                : wsStatus === 'connecting'
                  ? 'bg-amber-400'
                  : 'bg-gray-400'
            }`}
          />
          <span>{wsStatus === 'live' ? 'MCP sync' : wsStatus}</span>
        </div>

        {/* Copy PNG */}
        <button
          className="btn !h-7 !px-2.5 text-[11.5px]"
          disabled={!activePath}
          onClick={() => void copyPng()}
          title="Copy high-DPI 2× PNG to clipboard"
        >
          <ClipboardCopy size={13} />
          <span className="hidden lg:inline">Copy</span>
        </button>

        {/* Export Menu */}
        <div className="relative">
          <button
            className="btn btn-primary !h-7 !px-2.5 text-[11.5px]"
            disabled={!activePath}
            onClick={() => setOpenMenu(openMenu === 'export' ? null : 'export')}
          >
            <Download size={13} />
            <span>Export</span>
          </button>

          {openMenu === 'export' && (
            <div className="pop-in absolute right-0 top-9 z-40 w-52 rounded-xl border border-[#e7e5e0] bg-white p-1.5 shadow-lg">
              <button
                onClick={() => triggerDownload('svg', 2, false)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] hover:bg-[#f5f4f1]"
              >
                <span>Vector SVG</span>
                <span className="font-mono text-[10px] text-[#9ca3af]">.svg</span>
              </button>
              <button
                onClick={() => triggerDownload('png', 2, false)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] hover:bg-[#f5f4f1]"
              >
                <span>PNG 2× (White)</span>
                <span className="font-mono text-[10px] text-[#9ca3af]">.png</span>
              </button>
              <button
                onClick={() => triggerDownload('png', 3, false)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] hover:bg-[#f5f4f1]"
              >
                <span>PNG 3× (Ultra HD)</span>
                <span className="font-mono text-[10px] text-[#9ca3af]">.png</span>
              </button>
              <button
                onClick={() => triggerDownload('png', 2, true)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] hover:bg-[#f5f4f1]"
              >
                <span>PNG 2× (Transparent)</span>
                <span className="font-mono text-[10px] text-[#9ca3af]">alpha</span>
              </button>
              <div className="my-1 h-px bg-[#e7e5e0]" />
              <button
                onClick={() => void copySvg()}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] hover:bg-[#f5f4f1]"
              >
                <span>Copy SVG Markup</span>
                <span className="font-mono text-[10px] text-[#9ca3af]">text</span>
              </button>
            </div>
          )}
        </div>

        <button
          className={`icon-btn shrink-0 ${rightSidebarOpen ? '!bg-[#efede9] !text-[#1f2328]' : ''}`}
          onClick={toggleRightSidebar}
          title={rightSidebarOpen ? 'Hide inspector (Cmd+])' : 'Show inspector (Cmd+])'}
          aria-label="Toggle inspector"
        >
          <PanelRight size={15} />
        </button>
      </div>
    </header>
  );
};
