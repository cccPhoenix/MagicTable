import { create } from 'zustand';
import type {
  DiagramDocument,
  DiagramEdge,
  DiagramNode,
  MacroType,
  PatchOperation,
  PortSide,
} from '@magictable/schema';
import {
  createDiagram,
  fetchCatalog,
  fetchDiagram,
  fetchDiagramList,
  patchDiagram,
  renderPreview,
  saveDiagram,
  uploadAsset,
} from './api';
import { createNodeFromPalette, nextUniqueId } from './templates';
import type {
  ComponentCatalog,
  DiagramFileInfo,
  LayoutSnapshot,
  Point,
} from './types';

export interface ToastMessage {
  id: number;
  text: string;
  kind: 'info' | 'success' | 'error';
}

interface EditorState {
  workspaceDir: string;
  catalog: ComponentCatalog | null;
  files: DiagramFileInfo[];
  activePath: string | null;
  activeAbsolutePath: string | null;
  document: DiagramDocument | null;
  svg: string;
  layout: LayoutSnapshot | null;

  loading: boolean;
  saving: boolean;
  wsStatus: 'connecting' | 'live' | 'offline';
  error: string | null;
  toast: ToastMessage | null;

  past: DiagramDocument[];
  future: DiagramDocument[];

  selectedNodeIds: string[];
  selectedEdgeId: string | null;
  highlightedNodeIds: string[];

  leftTab: 'files' | 'components';
  inspectorTab: 'inspect' | 'design' | 'json';
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  showGrid: boolean;
  showMacroIndicators: boolean;

  zoom: number;
  panX: number;
  panY: number;
  fitCounter: number;

  // Actions
  init: () => Promise<void>;
  refreshFiles: () => Promise<void>;
  openDiagram: (path: string, opts?: { preserveViewport?: boolean; silent?: boolean }) => Promise<void>;
  createNewDiagram: (path: string, doc: DiagramDocument) => Promise<void>;

  commitDocument: (
    nextDoc: DiagramDocument,
    opts?: { pushHistory?: boolean; immediateSave?: boolean },
  ) => Promise<void>;
  applyPatches: (ops: PatchOperation[], pushHistory?: boolean) => Promise<void>;

  undo: () => Promise<void>;
  redo: () => Promise<void>;

  selectNodes: (ids: string[]) => void;
  toggleNodeSelection: (id: string) => void;
  selectEdge: (id: string | null) => void;
  clearSelection: () => void;
  highlightNodes: (ids: string[]) => void;

  addNode: (
    kind: DiagramNode['kind'],
    opts?: { macroType?: MacroType; x?: number; y?: number; imageSrc?: string; imageLabel?: string },
  ) => Promise<void>;
  moveNodes: (nodeIds: string[], deltaX: number, deltaY: number) => Promise<void>;
  resizeNode: (nodeId: string, width: number, height: number) => Promise<void>;
  connectNodes: (
    fromId: string,
    fromPort: PortSide,
    toId: string,
    toPort: PortSide,
  ) => Promise<void>;
  updateEdgeWaypoints: (edgeId: string, waypoints: Point[] | undefined) => Promise<void>;
  deleteSelection: () => Promise<void>;
  duplicateSelection: () => Promise<void>;
  toggleMacroExpand: (nodeId: string) => Promise<void>;
  ungroupMacro: (nodeId: string) => Promise<void>;
  tidyLayout: (nodeIds?: string[]) => Promise<void>;
  uploadAndAttachImage: (file: File, targetNodeId?: string, dropPos?: Point) => Promise<void>;

  setLeftTab: (tab: 'files' | 'components') => void;
  setInspectorTab: (tab: 'inspect' | 'design' | 'json') => void;
  setLeftSidebarOpen: (open: boolean) => void;
  setRightSidebarOpen: (open: boolean) => void;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  toggleBothSidebars: () => void;
  setShowGrid: (show: boolean) => void;
  setShowMacroIndicators: (show: boolean) => Promise<void>;
  setViewport: (zoom: number, panX: number, panY: number) => void;
  triggerFit: () => void;
  setWsStatus: (status: 'connecting' | 'live' | 'offline') => void;
  handleExternalFileChange: (changedPath: string, changedAbsolutePath?: string) => Promise<void>;
  showToast: (text: string, kind?: ToastMessage['kind']) => void;
  clearToast: () => void;
}

const MAX_HISTORY = 50;
let saveTimer: number | undefined;
let lastLocalSaveAt = 0;
let toastSeq = 0;
let toastTimer: number | undefined;

function cloneDoc(doc: DiagramDocument): DiagramDocument {
  return JSON.parse(JSON.stringify(doc)) as DiagramDocument;
}

function dirnameOf(absPath: string | null): string | undefined {
  if (!absPath) return undefined;
  const idx = absPath.lastIndexOf('/');
  return idx > 0 ? absPath.slice(0, idx) : undefined;
}

function readSavedBool(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore storage restrictions
  }
  return fallback;
}

function writeSavedBool(key: string, val: boolean): void {
  try {
    window.localStorage.setItem(key, val ? 'true' : 'false');
  } catch {
    // ignore storage restrictions
  }
}

const isWideViewport = typeof window !== 'undefined' ? window.innerWidth >= 1040 : true;

export const useEditorStore = create<EditorState>((set, get) => ({
  workspaceDir: '',
  catalog: null,
  files: [],
  activePath: null,
  activeAbsolutePath: null,
  document: null,
  svg: '',
  layout: null,

  loading: false,
  saving: false,
  wsStatus: 'connecting',
  error: null,
  toast: null,

  past: [],
  future: [],

  selectedNodeIds: [],
  selectedEdgeId: null,
  highlightedNodeIds: [],

  leftTab: 'files',
  inspectorTab: 'inspect',
  leftSidebarOpen: readSavedBool('mt:leftSidebarOpen', isWideViewport),
  rightSidebarOpen: readSavedBool('mt:rightSidebarOpen', isWideViewport),
  showGrid: true,
  showMacroIndicators: true,

  zoom: 1,
  panX: 0,
  panY: 0,
  fitCounter: 0,

  showToast: (text, kind = 'info') => {
    const id = ++toastSeq;
    if (toastTimer !== undefined) window.clearTimeout(toastTimer);
    set({ toast: { id, text, kind } });
    toastTimer = window.setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 3000);
  },

  clearToast: () => set({ toast: null }),

  init: async () => {
    set({ loading: true, error: null });
    try {
      const [catalog, list] = await Promise.all([fetchCatalog(), fetchDiagramList()]);
      set({ catalog, files: list.files, workspaceDir: list.workspaceDir });

      // Check ?file=... URL param or pick first file
      const params = new URLSearchParams(window.location.search);
      const requested = params.get('file');
      const initial =
        (requested && list.files.find((f) => f.path === requested)?.path) ??
        list.files[0]?.path ??
        null;

      if (initial) {
        await get().openDiagram(initial);
      } else {
        set({ loading: false });
      }
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  },

  refreshFiles: async () => {
    try {
      const list = await fetchDiagramList();
      set({ files: list.files, workspaceDir: list.workspaceDir });
    } catch {
      // ignore transient network errors
    }
  },

  openDiagram: async (path, opts) => {
    if (!opts?.silent) set({ loading: true, error: null });
    try {
      const res = await fetchDiagram(path, get().showMacroIndicators);
      const prevPath = get().activePath;
      const isSwitching = prevPath !== res.path;

      set((state) => ({
        activePath: res.path,
        activeAbsolutePath: res.absolutePath,
        document: res.document,
        svg: res.svg,
        layout: res.layout,
        loading: false,
        error: null,
        past: isSwitching ? [] : state.past,
        future: isSwitching ? [] : state.future,
        selectedNodeIds: isSwitching ? [] : state.selectedNodeIds.filter((id) =>
          res.document.nodes.some((n) => n.id === id),
        ),
        selectedEdgeId: isSwitching
          ? null
          : state.selectedEdgeId && res.document.edges.some((e) => e.id === state.selectedEdgeId)
            ? state.selectedEdgeId
            : null,
        fitCounter: opts?.preserveViewport ? state.fitCounter : state.fitCounter + 1,
      }));

      // Keep URL query synchronized cleanly
      const url = new URL(window.location.href);
      url.searchParams.set('file', res.path);
      window.history.replaceState({}, '', url.toString());
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  },

  createNewDiagram: async (path, doc) => {
    set({ saving: true, error: null });
    try {
      lastLocalSaveAt = Date.now();
      const res = await createDiagram(path, doc, get().showMacroIndicators);
      await get().refreshFiles();
      set((state) => ({
        activePath: res.path,
        activeAbsolutePath: res.absolutePath,
        document: res.document,
        svg: res.svg,
        layout: res.layout,
        saving: false,
        past: [],
        future: [],
        selectedNodeIds: [],
        selectedEdgeId: null,
        fitCounter: state.fitCounter + 1,
      }));
      get().showToast(`Created ${res.path}`, 'success');
    } catch (err) {
      set({ saving: false });
      get().showToast(err instanceof Error ? err.message : 'Failed to create diagram', 'error');
    }
  },

  commitDocument: async (nextDoc, opts) => {
    const pushHistory = opts?.pushHistory ?? true;
    const immediateSave = opts?.immediateSave ?? false;
    const { activePath, activeAbsolutePath, document: prevDoc, showMacroIndicators } = get();
    if (!activePath) return;

    set((state) => ({
      document: nextDoc,
      past:
        pushHistory && prevDoc
          ? [...state.past.slice(-(MAX_HISTORY - 1)), cloneDoc(prevDoc)]
          : state.past,
      future: pushHistory ? [] : state.future,
    }));

    // Live render immediately
    try {
      const rendered = await renderPreview(nextDoc, {
        baseDir: dirnameOf(activeAbsolutePath),
        showMacroIndicators,
      });
      set({ svg: rendered.svg, layout: rendered.layout });
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Render error', 'error');
    }

    // Persist to disk (debounced or immediate)
    const doSave = async () => {
      const curPath = get().activePath;
      const curDoc = get().document;
      if (!curPath || !curDoc) return;
      set({ saving: true });
      try {
        lastLocalSaveAt = Date.now();
        const saved = await saveDiagram(curPath, curDoc, get().showMacroIndicators);
        set({
          saving: false,
          svg: saved.svg,
          layout: saved.layout,
          document: saved.document,
        });
        void get().refreshFiles();
      } catch (err) {
        set({ saving: false });
        get().showToast(err instanceof Error ? err.message : 'Failed to save', 'error');
      }
    };

    if (saveTimer !== undefined) window.clearTimeout(saveTimer);
    if (immediateSave) {
      await doSave();
    } else {
      saveTimer = window.setTimeout(() => {
        void doSave();
      }, 220);
    }
  },

  applyPatches: async (ops, pushHistory = true) => {
    const { activePath, document: prevDoc, showMacroIndicators } = get();
    if (!activePath || !prevDoc) return;
    set({ saving: true });
    try {
      lastLocalSaveAt = Date.now();
      const res = await patchDiagram(activePath, ops, showMacroIndicators);
      set((state) => ({
        document: res.document,
        svg: res.svg,
        layout: res.layout,
        saving: false,
        past: pushHistory
          ? [...state.past.slice(-(MAX_HISTORY - 1)), cloneDoc(prevDoc)]
          : state.past,
        future: pushHistory ? [] : state.future,
      }));
      void get().refreshFiles();
    } catch (err) {
      set({ saving: false });
      get().showToast(err instanceof Error ? err.message : 'Patch failed', 'error');
    }
  },

  undo: async () => {
    const { past, document: curDoc } = get();
    if (past.length === 0 || !curDoc) return;
    const prev = past[past.length - 1];
    set((state) => ({
      past: state.past.slice(0, -1),
      future: [cloneDoc(curDoc), ...state.future].slice(0, MAX_HISTORY),
    }));
    await get().commitDocument(prev, { pushHistory: false, immediateSave: true });
  },

  redo: async () => {
    const { future, document: curDoc } = get();
    if (future.length === 0 || !curDoc) return;
    const next = future[0];
    set((state) => ({
      future: state.future.slice(1),
      past: [...state.past, cloneDoc(curDoc)].slice(-MAX_HISTORY),
    }));
    await get().commitDocument(next, { pushHistory: false, immediateSave: true });
  },

  selectNodes: (ids) => set({ selectedNodeIds: ids, selectedEdgeId: null }),
  toggleNodeSelection: (id) =>
    set((state) => ({
      selectedEdgeId: null,
      selectedNodeIds: state.selectedNodeIds.includes(id)
        ? state.selectedNodeIds.filter((x) => x !== id)
        : [...state.selectedNodeIds, id],
    })),
  selectEdge: (id) => set({ selectedEdgeId: id, selectedNodeIds: [] }),
  clearSelection: () => set({ selectedNodeIds: [], selectedEdgeId: null, highlightedNodeIds: [] }),
  highlightNodes: (ids) => set({ highlightedNodeIds: ids }),

  addNode: async (kind, opts) => {
    const doc = get().document;
    if (!doc) return;
    const defaultStage = doc.stages[0]?.id;
    const node = createNodeFromPalette(kind, doc.nodes, {
      ...opts,
      stage: defaultStage,
    });
    const nextDoc: DiagramDocument = {
      ...doc,
      nodes: [...doc.nodes, node],
    };
    set({ selectedNodeIds: [node.id], selectedEdgeId: null });
    await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
  },

  moveNodes: async (nodeIds, deltaX, deltaY) => {
    const doc = get().document;
    if (!doc || (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1)) return;
    const idSet = new Set(nodeIds);
    const rx = Math.round(deltaX);
    const ry = Math.round(deltaY);
    const nextDoc: DiagramDocument = {
      ...doc,
      nodes: doc.nodes.map((n) => {
        if (!idSet.has(n.id)) return n;
        if (n.layout?.pinned && n.layout.x !== undefined && n.layout.y !== undefined) {
          return {
            ...n,
            layout: {
              ...n.layout,
              x: Math.round(n.layout.x + rx),
              y: Math.round(n.layout.y + ry),
            },
          };
        }
        return {
          ...n,
          layout: {
            ...(n.layout ?? {}),
            dx: Math.round((n.layout?.dx ?? 0) + rx),
            dy: Math.round((n.layout?.dy ?? 0) + ry),
          },
        };
      }),
    };
    await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
  },

  resizeNode: async (nodeId, width, height) => {
    const doc = get().document;
    if (!doc) return;
    const nextW = Math.max(40, Math.round(width / 4) * 4);
    const nextH = Math.max(24, Math.round(height / 4) * 4);
    const nextDoc: DiagramDocument = {
      ...doc,
      nodes: doc.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, layout: { ...(n.layout ?? {}), width: nextW, height: nextH } }
          : n,
      ),
    };
    await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
  },

  connectNodes: async (fromId, fromPort, toId, toPort) => {
    const doc = get().document;
    if (!doc || fromId === toId) return;
    const edgeId = nextUniqueId('e', new Set(doc.edges.map((e) => e.id)));
    const newEdge: DiagramEdge = {
      id: edgeId,
      from: fromId,
      to: toId,
      fromPort,
      toPort,
      style: 'solid',
      routing: 'orthogonal',
      arrow: 'end',
      labelPosition: 'mid',
      bundleCount: 1,
    };
    const nextDoc: DiagramDocument = {
      ...doc,
      edges: [...doc.edges, newEdge],
    };
    set({ selectedEdgeId: edgeId, selectedNodeIds: [] });
    await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
  },

  updateEdgeWaypoints: async (edgeId, waypoints) => {
    const doc = get().document;
    if (!doc) return;
    const nextDoc: DiagramDocument = {
      ...doc,
      edges: doc.edges.map((e) =>
        e.id === edgeId ? { ...e, waypoints: waypoints && waypoints.length > 0 ? waypoints : undefined } : e,
      ),
    };
    await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
  },

  deleteSelection: async () => {
    const { document: doc, selectedNodeIds, selectedEdgeId } = get();
    if (!doc) return;
    if (selectedEdgeId) {
      const nextDoc: DiagramDocument = {
        ...doc,
        edges: doc.edges.filter((e) => e.id !== selectedEdgeId),
      };
      set({ selectedEdgeId: null });
      await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
      return;
    }
    if (selectedNodeIds.length > 0) {
      const del = new Set(selectedNodeIds);
      const nextDoc: DiagramDocument = {
        ...doc,
        nodes: doc.nodes.filter((n) => !del.has(n.id) && (!n.parentId || !del.has(n.parentId))),
        edges: doc.edges.filter((e) => !del.has(e.from) && !del.has(e.to)),
      };
      set({ selectedNodeIds: [] });
      await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
    }
  },

  duplicateSelection: async () => {
    const { document: doc, selectedNodeIds } = get();
    if (!doc || selectedNodeIds.length === 0) return;
    const existingIds = new Set(doc.nodes.map((n) => n.id));
    const clones: DiagramNode[] = [];
    for (const id of selectedNodeIds) {
      const src = doc.nodes.find((n) => n.id === id);
      if (!src) continue;
      const newId = nextUniqueId(src.id, existingIds);
      existingIds.add(newId);
      const copy = JSON.parse(JSON.stringify(src)) as DiagramNode;
      copy.id = newId;
      if (copy.layout?.pinned && copy.layout.x !== undefined && copy.layout.y !== undefined) {
        copy.layout = { ...copy.layout, x: copy.layout.x + 28, y: copy.layout.y + 28 };
      } else {
        copy.layout = {
          ...(copy.layout ?? {}),
          dx: (copy.layout?.dx ?? 0) + 28,
          dy: (copy.layout?.dy ?? 0) + 28,
        };
      }
      clones.push(copy);
    }
    if (clones.length === 0) return;
    const nextDoc: DiagramDocument = {
      ...doc,
      nodes: [...doc.nodes, ...clones],
    };
    set({ selectedNodeIds: clones.map((c) => c.id), selectedEdgeId: null });
    await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
  },

  toggleMacroExpand: async (nodeId) => {
    await get().applyPatches([{ op: 'toggleExpand', id: nodeId }], true);
  },

  ungroupMacro: async (nodeId) => {
    await get().applyPatches([{ op: 'ungroupMacro', id: nodeId }], true);
    get().showToast('Ungrouped macro into editable primitives', 'info');
  },

  tidyLayout: async (nodeIds) => {
    await get().applyPatches([{ op: 'clearLayoutOverrides', nodeIds }], true);
    get().showToast('Auto-layout restored', 'success');
  },

  uploadAndAttachImage: async (file, targetNodeId, dropPos) => {
    const { activePath, document: doc } = get();
    if (!activePath || !doc) return;
    try {
      const uploaded = await uploadAsset(activePath, file);
      if (targetNodeId) {
        const target = doc.nodes.find((n) => n.id === targetNodeId);
        if (target && target.kind === 'image') {
          const nextDoc: DiagramDocument = {
            ...doc,
            nodes: doc.nodes.map((n) =>
              n.id === targetNodeId && n.kind === 'image'
                ? { ...n, src: uploaded.relativeSrc }
                : n,
            ),
          };
          await get().commitDocument(nextDoc, { pushHistory: true, immediateSave: true });
          get().showToast(`Attached ${uploaded.relativeSrc}`, 'success');
          return;
        }
      }
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      await get().addNode('image', {
        x: dropPos?.x,
        y: dropPos?.y,
        imageSrc: uploaded.relativeSrc,
        imageLabel: cleanName,
      });
      get().showToast(`Uploaded ${uploaded.relativeSrc}`, 'success');
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Image upload failed', 'error');
    }
  },

  setLeftTab: (tab) => set({ leftTab: tab }),
  setInspectorTab: (tab) => set({ inspectorTab: tab }),
  setLeftSidebarOpen: (open) => {
    writeSavedBool('mt:leftSidebarOpen', open);
    set({ leftSidebarOpen: open });
  },
  setRightSidebarOpen: (open) => {
    writeSavedBool('mt:rightSidebarOpen', open);
    set({ rightSidebarOpen: open });
  },
  toggleLeftSidebar: () => {
    const next = !get().leftSidebarOpen;
    writeSavedBool('mt:leftSidebarOpen', next);
    set({ leftSidebarOpen: next });
  },
  toggleRightSidebar: () => {
    const next = !get().rightSidebarOpen;
    writeSavedBool('mt:rightSidebarOpen', next);
    set({ rightSidebarOpen: next });
  },
  toggleBothSidebars: () => {
    const anyOpen = get().leftSidebarOpen || get().rightSidebarOpen;
    const next = !anyOpen;
    writeSavedBool('mt:leftSidebarOpen', next);
    writeSavedBool('mt:rightSidebarOpen', next);
    set({ leftSidebarOpen: next, rightSidebarOpen: next });
  },
  setShowGrid: (show) => set({ showGrid: show }),
  setShowMacroIndicators: async (show) => {
    set({ showMacroIndicators: show });
    const { activePath } = get();
    if (activePath) {
      await get().openDiagram(activePath, { preserveViewport: true, silent: true });
    }
  },
  setViewport: (zoom, panX, panY) => set({ zoom, panX, panY }),
  triggerFit: () => set((s) => ({ fitCounter: s.fitCounter + 1 })),
  setWsStatus: (status) => set({ wsStatus: status }),

  handleExternalFileChange: async (changedPath, changedAbsolutePath) => {
    await get().refreshFiles();
    const { activePath, activeAbsolutePath } = get();
    // Ignore file-watcher echo caused by our own recent save
    if (Date.now() - lastLocalSaveAt < 900) return;

    if (
      activePath &&
      (changedPath === activePath ||
        (changedAbsolutePath && changedAbsolutePath === activeAbsolutePath))
    ) {
      await get().openDiagram(activePath, { preserveViewport: true, silent: true });
      get().showToast('Synced external update from MCP / disk', 'info');
    }
  },
}));
