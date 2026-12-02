import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, PanelLeftOpen, PanelRightOpen, Plus } from 'lucide-react';
import type { DiagramNode, MacroType, PortSide } from '@magictable/schema';
import { useEditorStore } from '../store';
import type { LayoutNodeInfo, Point, Rect, SnapGuide } from '../types';

type DragMode =
  | {
      kind: 'pan';
      startClientX: number;
      startClientY: number;
      origPanX: number;
      origPanY: number;
    }
  | {
      kind: 'move';
      nodeIds: string[];
      anchorId: string;
      startSvg: Point;
      origAnchorRect: Rect;
      dx: number;
      dy: number;
      moved: boolean;
    }
  | {
      kind: 'resize';
      nodeId: string;
      corner: 'nw' | 'ne' | 'sw' | 'se';
      startSvg: Point;
      origRect: Rect;
      nextWidth: number;
      nextHeight: number;
    }
  | {
      kind: 'connect';
      fromNodeId: string;
      fromPort: Exclude<PortSide, 'auto'>;
      startPoint: Point;
      currentSvg: Point;
      targetNodeId: string | null;
      targetPort: Exclude<PortSide, 'auto'> | null;
    }
  | {
      kind: 'waypoint';
      edgeId: string;
      waypointIndex: number; // -1 means inserting new midpoint waypoint
      currentSvg: Point;
    }
  | {
      kind: 'marquee';
      startSvg: Point;
      currentSvg: Point;
    };

const SNAP_THRESHOLD = 6;

function portPoint(rect: Rect, side: Exclude<PortSide, 'auto'>): Point {
  switch (side) {
    case 'top':
      return { x: rect.x + rect.width / 2, y: rect.y };
    case 'bottom':
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height };
    case 'left':
      return { x: rect.x, y: rect.y + rect.height / 2 };
    case 'right':
      return { x: rect.x + rect.width, y: rect.y + rect.height / 2 };
  }
}

function nearestPort(rect: Rect, p: Point): Exclude<PortSide, 'auto'> {
  const sides: Array<Exclude<PortSide, 'auto'>> = ['top', 'bottom', 'left', 'right'];
  let best: Exclude<PortSide, 'auto'> = 'top';
  let bestDist = Infinity;
  for (const s of sides) {
    const pt = portPoint(rect, s);
    const d = Math.hypot(pt.x - p.x, pt.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

function computeSnap(
  movingRect: Rect,
  rawDx: number,
  rawDy: number,
  others: LayoutNodeInfo[],
): { dx: number; dy: number; guides: SnapGuide[] } {
  const candX = movingRect.x + rawDx;
  const candY = movingRect.y + rawDy;
  const candCx = candX + movingRect.width / 2;
  const candCy = candY + movingRect.height / 2;
  const candR = candX + movingRect.width;
  const candB = candY + movingRect.height;

  let bestSnapX: { delta: number; guide: SnapGuide } | null = null;
  let bestSnapY: { delta: number; guide: SnapGuide } | null = null;

  for (const other of others) {
    const r = other.rect;
    const oCx = r.x + r.width / 2;
    const oCy = r.y + r.height / 2;
    const oR = r.x + r.width;
    const oB = r.y + r.height;

    const xPairs: Array<[number, number]> = [
      [candCx, oCx],
      [candX, r.x],
      [candR, oR],
      [candX, oR],
      [candR, r.x],
    ];
    for (const [a, b] of xPairs) {
      const diff = b - a;
      if (Math.abs(diff) <= SNAP_THRESHOLD) {
        if (!bestSnapX || Math.abs(diff) < Math.abs(bestSnapX.delta)) {
          bestSnapX = {
            delta: diff,
            guide: {
              orientation: 'v',
              position: b,
              from: Math.min(candY, r.y) - 18,
              to: Math.max(candB, oB) + 18,
            },
          };
        }
      }
    }

    const yPairs: Array<[number, number]> = [
      [candCy, oCy],
      [candY, r.y],
      [candB, oB],
      [candY, oB],
      [candB, r.y],
    ];
    for (const [a, b] of yPairs) {
      const diff = b - a;
      if (Math.abs(diff) <= SNAP_THRESHOLD) {
        if (!bestSnapY || Math.abs(diff) < Math.abs(bestSnapY.delta)) {
          bestSnapY = {
            delta: diff,
            guide: {
              orientation: 'h',
              position: b,
              from: Math.min(candX, r.x) - 18,
              to: Math.max(candR, oR) + 18,
            },
          };
        }
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (bestSnapX) guides.push(bestSnapX.guide);
  if (bestSnapY) guides.push(bestSnapY.guide);

  return {
    dx: Math.round(rawDx + (bestSnapX?.delta ?? 0)),
    dy: Math.round(rawDy + (bestSnapY?.delta ?? 0)),
    guides,
  };
}

export const CanvasViewport: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const document = useEditorStore((s) => s.document);
  const svg = useEditorStore((s) => s.svg);
  const layout = useEditorStore((s) => s.layout);
  const loading = useEditorStore((s) => s.loading);
  const showGrid = useEditorStore((s) => s.showGrid);
  const leftSidebarOpen = useEditorStore((s) => s.leftSidebarOpen);
  const rightSidebarOpen = useEditorStore((s) => s.rightSidebarOpen);
  const selectedNodeIds = useEditorStore((s) => s.selectedNodeIds);
  const selectedEdgeId = useEditorStore((s) => s.selectedEdgeId);
  const highlightedNodeIds = useEditorStore((s) => s.highlightedNodeIds);
  const zoom = useEditorStore((s) => s.zoom);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const fitCounter = useEditorStore((s) => s.fitCounter);

  const selectNodes = useEditorStore((s) => s.selectNodes);
  const toggleNodeSelection = useEditorStore((s) => s.toggleNodeSelection);
  const selectEdge = useEditorStore((s) => s.selectEdge);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const setViewport = useEditorStore((s) => s.setViewport);
  const triggerFit = useEditorStore((s) => s.triggerFit);
  const moveNodes = useEditorStore((s) => s.moveNodes);
  const resizeNode = useEditorStore((s) => s.resizeNode);
  const connectNodes = useEditorStore((s) => s.connectNodes);
  const updateEdgeWaypoints = useEditorStore((s) => s.updateEdgeWaypoints);
  const toggleMacroExpand = useEditorStore((s) => s.toggleMacroExpand);
  const addNode = useEditorStore((s) => s.addNode);
  const uploadAndAttachImage = useEditorStore((s) => s.uploadAndAttachImage);
  const setLeftSidebarOpen = useEditorStore((s) => s.setLeftSidebarOpen);
  const setRightSidebarOpen = useEditorStore((s) => s.setRightSidebarOpen);

  const [drag, setDrag] = useState<DragMode | null>(null);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);
  const [isFileDragOver, setIsFileDragOver] = useState(false);

  const nodeInfoMap = useMemo(() => {
    const m = new Map<string, LayoutNodeInfo>();
    if (layout) {
      for (const n of layout.nodes) m.set(n.id, n);
    }
    return m;
  }, [layout]);

  const docNodeIdSet = useMemo(
    () => new Set(document?.nodes.map((n) => n.id) ?? []),
    [document],
  );

  // Fit diagram cleanly inside viewport whenever fitCounter changes
  const fitToView = useCallback(() => {
    const el = containerRef.current;
    if (!el || !layout) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 60 || rect.height < 60) return;
    const marginX = Math.min(48, Math.max(12, rect.width * 0.08));
    const marginY = Math.min(48, Math.max(12, rect.height * 0.08));
    const scaleX = (rect.width - marginX * 2) / Math.max(layout.width, 1);
    const scaleY = (rect.height - marginY * 2) / Math.max(layout.height, 1);
    const nextZoom = Math.max(0.2, Math.min(1.12, Math.min(scaleX, scaleY)));
    const nextPanX = Math.round((rect.width - layout.width * nextZoom) / 2);
    const nextPanY = Math.round((rect.height - layout.height * nextZoom) / 2);
    setViewport(nextZoom, nextPanX, nextPanY);
  }, [layout, setViewport]);

  useEffect(() => {
    if (fitCounter > 0) {
      fitToView();
    }
  }, [fitCounter, fitToView]);

  // Re-fit smoothly if the viewport resizes significantly from a tiny initial width
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let lastW = el.getBoundingClientRect().width;
    const ro = new ResizeObserver((entries) => {
      const nextW = entries[0]?.contentRect.width ?? lastW;
      if (Math.abs(nextW - lastW) > 80) {
        lastW = nextW;
        fitToView();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitToView]);

  // Space-key pan mode + global keyboard shortcuts
  useEffect(() => {
    const isInputFocused = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputFocused(e.target)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) void useEditorStore.getState().redo();
        else void useEditorStore.getState().undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        void useEditorStore.getState().duplicateSelection();
        return;
      }
      if (mod && e.key === '0') {
        e.preventDefault();
        triggerFit();
        return;
      }
      if (mod && e.key === '[') {
        e.preventDefault();
        useEditorStore.getState().toggleLeftSidebar();
        return;
      }
      if (mod && e.key === ']') {
        e.preventDefault();
        useEditorStore.getState().toggleRightSidebar();
        return;
      }
      if (mod && e.key === '\\') {
        e.preventDefault();
        useEditorStore.getState().toggleBothSidebars();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        void useEditorStore.getState().deleteSelection();
        return;
      }
      if (e.key === 'Escape') {
        clearSelection();
        setDrag(null);
        setSnapGuides([]);
        return;
      }

      // Precision arrow key nudge
      const sel = useEditorStore.getState().selectedNodeIds;
      if (sel.length > 0 && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 12 : 4;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        void moveNodes(sel, dx, dy);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [clearSelection, moveNodes, triggerFit]);

  // Native non-passive wheel zoom/pan handler
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const state = useEditorStore.getState();
      if (e.ctrlKey || e.metaKey) {
        const rect = el.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const factor = Math.exp(-e.deltaY * 0.0025);
        const nextZoom = Math.max(0.2, Math.min(3, state.zoom * factor));
        const ratio = nextZoom / state.zoom;
        const nextPanX = cursorX - (cursorX - state.panX) * ratio;
        const nextPanY = cursorY - (cursorY - state.panY) * ratio;
        state.setViewport(nextZoom, nextPanX, nextPanY);
      } else {
        state.setViewport(state.zoom, state.panX - e.deltaX, state.panY - e.deltaY);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const clientToSvg = useCallback(
    (clientX: number, clientY: number): Point => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - panX) / zoom,
        y: (clientY - rect.top - panY) / zoom,
      };
    },
    [panX, panY, zoom],
  );

  // Resolve DOM target back to document node/edge ID
  const hitTestDom = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return { toggleMacroId: null, nodeId: null, edgeId: null };
    const toggleEl = target.closest('[data-mt-toggle-macro]');
    if (toggleEl) {
      return {
        toggleMacroId: toggleEl.getAttribute('data-mt-toggle-macro'),
        nodeId: null,
        edgeId: null,
      };
    }
    const edgeEl = target.closest('[data-mt-edge-id]');
    if (edgeEl) {
      const edgeId = edgeEl.getAttribute('data-mt-edge-id');
      if (edgeId && document?.edges.some((e) => e.id === edgeId)) {
        return { toggleMacroId: null, nodeId: null, edgeId };
      }
    }
    const nodeEl = target.closest('[data-mt-node-id]');
    if (nodeEl) {
      const rawId = nodeEl.getAttribute('data-mt-node-id');
      const macroId = nodeEl.getAttribute('data-mt-macro-id');
      // If clicking an expanded macro child that isn't an independent document node, select its parent macro
      const resolvedId =
        rawId && docNodeIdSet.has(rawId)
          ? rawId
          : macroId && docNodeIdSet.has(macroId)
            ? macroId
            : null;
      return { toggleMacroId: null, nodeId: resolvedId, edgeId: null };
    }
    return { toggleMacroId: null, nodeId: null, edgeId: null };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || spacePressed) {
      e.preventDefault();
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      setDrag({
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origPanX: panX,
        origPanY: panY,
      });
      return;
    }

    if (e.button !== 0) return;

    const hit = hitTestDom(e.target);
    if (hit.toggleMacroId) {
      e.stopPropagation();
      void toggleMacroExpand(hit.toggleMacroId);
      return;
    }

    if (hit.edgeId) {
      e.stopPropagation();
      selectEdge(hit.edgeId);
      return;
    }

    if (hit.nodeId) {
      e.stopPropagation();
      const alreadySelected = selectedNodeIds.includes(hit.nodeId);
      let nextSelected: string[];
      if (e.shiftKey) {
        toggleNodeSelection(hit.nodeId);
        nextSelected = alreadySelected
          ? selectedNodeIds.filter((id) => id !== hit.nodeId)
          : [...selectedNodeIds, hit.nodeId];
      } else if (alreadySelected) {
        nextSelected = selectedNodeIds;
      } else {
        selectNodes([hit.nodeId]);
        nextSelected = [hit.nodeId];
      }

      const anchorInfo = nodeInfoMap.get(hit.nodeId);
      if (anchorInfo && nextSelected.length > 0) {
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        setDrag({
          kind: 'move',
          nodeIds: nextSelected,
          anchorId: hit.nodeId,
          startSvg: clientToSvg(e.clientX, e.clientY),
          origAnchorRect: anchorInfo.rect,
          dx: 0,
          dy: 0,
          moved: false,
        });
      }
      return;
    }

    // Background click -> marquee with Shift, otherwise pan
    const svgPt = clientToSvg(e.clientX, e.clientY);
    clearSelection();
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    if (e.shiftKey) {
      setDrag({ kind: 'marquee', startSvg: svgPt, currentSvg: svgPt });
    } else {
      setDrag({
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origPanX: panX,
        origPanY: panY,
      });
    }
  };

  const onDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const hit = hitTestDom(e.target);
    if (!hit.nodeId || !document) return;
    const node = document.nodes.find((n) => n.id === hit.nodeId);
    if (node?.kind === 'macro') {
      void toggleMacroExpand(node.id);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) {
      const hit = hitTestDom(e.target);
      setHoveredNodeId(hit.nodeId);
      setHoveredEdgeId(hit.edgeId);
      return;
    }

    if (drag.kind === 'pan') {
      setViewport(
        zoom,
        drag.origPanX + (e.clientX - drag.startClientX),
        drag.origPanY + (e.clientY - drag.startClientY),
      );
      return;
    }

    const svgPt = clientToSvg(e.clientX, e.clientY);

    if (drag.kind === 'move') {
      const rawDx = svgPt.x - drag.startSvg.x;
      const rawDy = svgPt.y - drag.startSvg.y;
      const movingSet = new Set(drag.nodeIds);
      const others = (layout?.nodes ?? []).filter(
        (n) => !movingSet.has(n.id) && !n.fromMacroId && docNodeIdSet.has(n.id),
      );
      const snapped = e.altKey
        ? { dx: Math.round(rawDx), dy: Math.round(rawDy), guides: [] }
        : computeSnap(drag.origAnchorRect, rawDx, rawDy, others);
      setSnapGuides(snapped.guides);
      setDrag({
        ...drag,
        dx: snapped.dx,
        dy: snapped.dy,
        moved: drag.moved || Math.hypot(rawDx, rawDy) > 3,
      });
      return;
    }

    if (drag.kind === 'resize') {
      const dx = svgPt.x - drag.startSvg.x;
      const dy = svgPt.y - drag.startSvg.y;
      const wSign = drag.corner === 'ne' || drag.corner === 'se' ? 1 : -1;
      const hSign = drag.corner === 'sw' || drag.corner === 'se' ? 1 : -1;
      const nextWidth = Math.max(44, Math.round((drag.origRect.width + dx * wSign) / 4) * 4);
      const nextHeight = Math.max(24, Math.round((drag.origRect.height + dy * hSign) / 4) * 4);
      setDrag({ ...drag, nextWidth, nextHeight });
      return;
    }

    if (drag.kind === 'connect') {
      // Find hovered candidate target node
      let targetNodeId: string | null = null;
      let targetPort: Exclude<PortSide, 'auto'> | null = null;
      for (const n of layout?.nodes ?? []) {
        if (n.id === drag.fromNodeId || !docNodeIdSet.has(n.id)) continue;
        const pad = 10;
        if (
          svgPt.x >= n.rect.x - pad &&
          svgPt.x <= n.rect.x + n.rect.width + pad &&
          svgPt.y >= n.rect.y - pad &&
          svgPt.y <= n.rect.y + n.rect.height + pad
        ) {
          targetNodeId = n.id;
          targetPort = nearestPort(n.rect, svgPt);
          break;
        }
      }
      setDrag({ ...drag, currentSvg: svgPt, targetNodeId, targetPort });
      return;
    }

    if (drag.kind === 'waypoint') {
      setDrag({ ...drag, currentSvg: { x: Math.round(svgPt.x / 4) * 4, y: Math.round(svgPt.y / 4) * 4 } });
      return;
    }

    if (drag.kind === 'marquee') {
      setDrag({ ...drag, currentSvg: svgPt });
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    if ((e.currentTarget as HTMLDivElement).hasPointerCapture(e.pointerId)) {
      (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
    }

    const finished = drag;
    setDrag(null);
    setSnapGuides([]);

    if (finished.kind === 'move' && finished.moved && (finished.dx !== 0 || finished.dy !== 0)) {
      void moveNodes(finished.nodeIds, finished.dx, finished.dy);
    } else if (finished.kind === 'resize') {
      if (
        finished.nextWidth !== finished.origRect.width ||
        finished.nextHeight !== finished.origRect.height
      ) {
        void resizeNode(finished.nodeId, finished.nextWidth, finished.nextHeight);
      }
    } else if (finished.kind === 'connect') {
      if (finished.targetNodeId && finished.targetPort) {
        void connectNodes(
          finished.fromNodeId,
          finished.fromPort,
          finished.targetNodeId,
          finished.targetPort,
        );
      }
    } else if (finished.kind === 'waypoint' && document) {
      const edge = document.edges.find((ed) => ed.id === finished.edgeId);
      if (edge) {
        const existing = [...(edge.waypoints ?? [])];
        if (finished.waypointIndex === -1) {
          existing.push(finished.currentSvg);
        } else {
          existing[finished.waypointIndex] = finished.currentSvg;
        }
        void updateEdgeWaypoints(finished.edgeId, existing);
      }
    } else if (finished.kind === 'marquee' && layout) {
      const minX = Math.min(finished.startSvg.x, finished.currentSvg.x);
      const maxX = Math.max(finished.startSvg.x, finished.currentSvg.x);
      const minY = Math.min(finished.startSvg.y, finished.currentSvg.y);
      const maxY = Math.max(finished.startSvg.y, finished.currentSvg.y);
      const hits = layout.nodes
        .filter(
          (n) =>
            docNodeIdSet.has(n.id) &&
            n.rect.x + n.rect.width >= minX &&
            n.rect.x <= maxX &&
            n.rect.y + n.rect.height >= minY &&
            n.rect.y <= maxY,
        )
        .map((n) => n.id);
      if (hits.length > 0) selectNodes(hits);
    }
  };

  // Drag-and-drop palette items or local image files from OS Finder
  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      setIsFileDragOver(true);
    }
  };

  const onDragLeave = () => setIsFileDragOver(false);

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsFileDragOver(false);
    const pt = clientToSvg(e.clientX, e.clientY);

    // 1. Component dragged from LeftSidebar
    const paletteRaw = e.dataTransfer.getData('application/x-magictable-item');
    if (paletteRaw) {
      try {
        const item = JSON.parse(paletteRaw) as {
          kind: DiagramNode['kind'];
          macroType?: MacroType;
        };
        void addNode(item.kind, {
          macroType: item.macroType,
          x: pt.x - 75,
          y: pt.y - 24,
        });
      } catch {
        // ignore invalid payload
      }
      return;
    }

    // 2. Local image file dropped onto canvas or onto an existing image node
    const file = Array.from(e.dataTransfer.files).find((f) =>
      /\.(png|jpe?g|webp|svg|gif)$/i.test(f.name) || f.type.startsWith('image/'),
    );
    if (file) {
      const hit = hitTestDom(e.target);
      void uploadAndAttachImage(file, hit.nodeId ?? undefined, { x: pt.x - 48, y: pt.y - 40 });
    }
  };

  // Handle starting a port drag or resize drag from SVG overlay handles
  const startPortDrag = (
    e: React.PointerEvent,
    nodeId: string,
    side: Exclude<PortSide, 'auto'>,
    pt: Point,
  ) => {
    e.stopPropagation();
    containerRef.current?.setPointerCapture(e.pointerId);
    setDrag({
      kind: 'connect',
      fromNodeId: nodeId,
      fromPort: side,
      startPoint: pt,
      currentSvg: pt,
      targetNodeId: null,
      targetPort: null,
    });
  };

  const startResizeDrag = (
    e: React.PointerEvent,
    nodeId: string,
    corner: 'nw' | 'ne' | 'sw' | 'se',
    rect: Rect,
  ) => {
    e.stopPropagation();
    containerRef.current?.setPointerCapture(e.pointerId);
    setDrag({
      kind: 'resize',
      nodeId,
      corner,
      startSvg: clientToSvg(e.clientX, e.clientY),
      origRect: rect,
      nextWidth: rect.width,
      nextHeight: rect.height,
    });
  };

  const startWaypointDrag = (
    e: React.PointerEvent,
    edgeId: string,
    waypointIndex: number,
    pt: Point,
  ) => {
    e.stopPropagation();
    containerRef.current?.setPointerCapture(e.pointerId);
    setDrag({ kind: 'waypoint', edgeId, waypointIndex, currentSvg: pt });
  };

  const singleSelectedInfo =
    selectedNodeIds.length === 1 ? nodeInfoMap.get(selectedNodeIds[0]) ?? null : null;

  const selectedEdgeLayout = useMemo(
    () => (selectedEdgeId ? layout?.edges.find((e) => e.id === selectedEdgeId) ?? null : null),
    [layout, selectedEdgeId],
  );

  const selectedDocEdge = useMemo(
    () => (selectedEdgeId ? document?.edges.find((e) => e.id === selectedEdgeId) ?? null : null),
    [document, selectedEdgeId],
  );

  const zoomStep = (delta: number) => {
    const el = containerRef.current;
    const nextZoom = Math.max(0.2, Math.min(3, Math.round((zoom + delta) * 20) / 20));
    if (!el) {
      setViewport(nextZoom, panX, panY);
      return;
    }
    const r = el.getBoundingClientRect();
    const cx = r.width / 2;
    const cy = r.height / 2;
    const ratio = nextZoom / zoom;
    setViewport(nextZoom, cx - (cx - panX) * ratio, cy - (cy - panY) * ratio);
  };

  const cursorClass =
    drag?.kind === 'pan' || spacePressed
      ? 'cursor-grab active:cursor-grabbing'
      : drag?.kind === 'connect'
        ? 'cursor-crosshair'
        : 'cursor-default';

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={onDoubleClick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative flex-1 overflow-hidden select-none bg-[#f3f2ee] ${cursorClass}`}
      style={
        showGrid
          ? {
              backgroundImage: 'radial-gradient(#d5d2ca 1px, transparent 1px)',
              backgroundSize: `${Math.max(12, 20 * zoom)}px ${Math.max(12, 20 * zoom)}px`,
              backgroundPosition: `${panX}px ${panY}px`,
            }
          : undefined
      }
    >
      {isFileDragOver && (
        <div className="pointer-events-none absolute inset-4 z-30 flex items-center justify-center rounded-xl border-2 border-dashed border-[#3b6ea8] bg-[#e6eef7]/60 backdrop-blur-[1px]">
          <div className="rounded-lg bg-white px-4 py-2 text-xs font-medium text-[#1f2328] shadow-sm">
            Drop image to upload into sibling assets/ folder
          </div>
        </div>
      )}

      {/* Floating sidebar reopen tabs when panels are collapsed */}
      {!leftSidebarOpen && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setLeftSidebarOpen(true)}
          title="Show Files & Components (Cmd+[)"
          className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-lg border border-[#e7e5e0] bg-white/95 px-2.5 py-1.5 text-[11.5px] font-medium text-[#4b5563] shadow-xs backdrop-blur-xs transition hover:border-[#d1cfc9] hover:text-[#1f2328]"
        >
          <PanelLeftOpen size={13.5} />
          <span className="hidden sm:inline">Files</span>
        </button>
      )}

      {!rightSidebarOpen && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setRightSidebarOpen(true)}
          title="Show Inspector (Cmd+])"
          className="absolute right-3 top-3 z-10 flex max-w-[200px] items-center gap-1.5 rounded-lg border border-[#e7e5e0] bg-white/95 px-2.5 py-1.5 text-[11.5px] font-medium text-[#4b5563] shadow-xs backdrop-blur-xs transition hover:border-[#3b6ea8]/50 hover:text-[#1f2328]"
        >
          <PanelRightOpen size={13.5} className={selectedNodeIds.length > 0 || selectedEdgeId ? 'text-[#3b6ea8]' : ''} />
          <span className="truncate">
            {selectedNodeIds.length === 1
              ? (document?.nodes.find((n) => n.id === selectedNodeIds[0])?.label || selectedNodeIds[0])
              : selectedNodeIds.length > 1
                ? `${selectedNodeIds.length} selected`
                : selectedEdgeId
                  ? 'Connector'
                  : 'Inspector'}
          </span>
        </button>
      )}

      {loading && !svg && (
        <div className="flex h-full items-center justify-center text-xs text-[#6b7280]">
          Loading diagram…
        </div>
      )}

      {!loading && !document && (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
          <div className="text-sm font-medium text-[#1f2328]">No diagram selected</div>
          <div className="text-xs text-[#6b7280]">
            Choose a <code className="font-mono">*.mt.json</code> file from the sidebar or create a new model diagram.
          </div>
        </div>
      )}

      {layout && svg && (
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            width: layout.width,
            height: layout.height,
          }}
        >
          {/* Paper Sheet */}
          <div
            className="diagram-sheet relative rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_10px_28px_rgba(31,35,40,0.06)] ring-1 ring-[#e4e2dc]"
            style={{ width: layout.width, height: layout.height }}
          >
            <div dangerouslySetInnerHTML={{ __html: svg }} />

            {/* Crisp Interactive Vector Overlay (exact 1:1 SVG coordinates) */}
            <svg
              className="pointer-events-none absolute inset-0 overflow-visible"
              width={layout.width}
              height={layout.height}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
            >
              {/* Hover outline */}
              {hoveredNodeId &&
                !selectedNodeIds.includes(hoveredNodeId) &&
                nodeInfoMap.has(hoveredNodeId) && (() => {
                  const r = nodeInfoMap.get(hoveredNodeId)!.rect;
                  return (
                    <rect
                      x={r.x - 3}
                      y={r.y - 3}
                      width={r.width + 6}
                      height={r.height + 6}
                      rx={10}
                      fill="none"
                      stroke="#3b6ea8"
                      strokeWidth={1.25 / zoom}
                      strokeOpacity={0.45}
                    />
                  );
                })()}

              {/* Hovered edge outline */}
              {hoveredEdgeId &&
                hoveredEdgeId !== selectedEdgeId &&
                layout.edges
                  .filter((e) => e.id === hoveredEdgeId)
                  .map((e) =>
                    e.paths.map((d, idx) => (
                      <path
                        key={`he-${idx}`}
                        d={d}
                        fill="none"
                        stroke="#3b6ea8"
                        strokeWidth={4 / zoom}
                        strokeOpacity={0.22}
                        strokeLinecap="round"
                      />
                    )),
                  )}

              {/* Diagnostic highlights */}
              {highlightedNodeIds.map((nid) => {
                const info = nodeInfoMap.get(nid);
                if (!info) return null;
                return (
                  <rect
                    key={`diag-${nid}`}
                    x={info.rect.x - 5}
                    y={info.rect.y - 5}
                    width={info.rect.width + 10}
                    height={info.rect.height + 10}
                    rx={11}
                    fill="#fef3c7"
                    fillOpacity={0.25}
                    stroke="#d97706"
                    strokeWidth={2 / zoom}
                    strokeDasharray={`${5 / zoom} ${3 / zoom}`}
                  />
                );
              })}

              {/* Selected node bounding boxes */}
              {selectedNodeIds.map((nid) => {
                const info = nodeInfoMap.get(nid);
                if (!info) return null;
                const offsetX =
                  drag?.kind === 'move' && drag.nodeIds.includes(nid) ? drag.dx : 0;
                const offsetY =
                  drag?.kind === 'move' && drag.nodeIds.includes(nid) ? drag.dy : 0;
                const r =
                  drag?.kind === 'resize' && drag.nodeId === nid
                    ? {
                        ...info.rect,
                        width: drag.nextWidth,
                        height: drag.nextHeight,
                      }
                    : {
                        x: info.rect.x + offsetX,
                        y: info.rect.y + offsetY,
                        width: info.rect.width,
                        height: info.rect.height,
                      };
                return (
                  <g key={`sel-${nid}`}>
                    <rect
                      x={r.x - 3}
                      y={r.y - 3}
                      width={r.width + 6}
                      height={r.height + 6}
                      rx={10}
                      fill={offsetX || offsetY ? '#3b6ea8' : 'none'}
                      fillOpacity={offsetX || offsetY ? 0.07 : 0}
                      stroke="#3b6ea8"
                      strokeWidth={1.6 / zoom}
                    />
                  </g>
                );
              })}

              {/* Resize & Port handles for single selected node */}
              {singleSelectedInfo && (!drag || drag.kind === 'resize') && (() => {
                const r =
                  drag?.kind === 'resize' && drag.nodeId === singleSelectedInfo.id
                    ? {
                        ...singleSelectedInfo.rect,
                        width: drag.nextWidth,
                        height: drag.nextHeight,
                      }
                    : singleSelectedInfo.rect;
                const hSize = 7 / zoom;
                const pRadius = 4.6 / zoom;
                const corners: Array<{ key: 'nw' | 'ne' | 'sw' | 'se'; x: number; y: number; cursor: string }> = [
                  { key: 'nw', x: r.x - 3, y: r.y - 3, cursor: 'nwse-resize' },
                  { key: 'ne', x: r.x + r.width + 3, y: r.y - 3, cursor: 'nesw-resize' },
                  { key: 'sw', x: r.x - 3, y: r.y + r.height + 3, cursor: 'nesw-resize' },
                  { key: 'se', x: r.x + r.width + 3, y: r.y + r.height + 3, cursor: 'nwse-resize' },
                ];
                const ports: Array<{ side: Exclude<PortSide, 'auto'>; pt: Point }> = [
                  { side: 'top', pt: portPoint(r, 'top') },
                  { side: 'bottom', pt: portPoint(r, 'bottom') },
                  { side: 'left', pt: portPoint(r, 'left') },
                  { side: 'right', pt: portPoint(r, 'right') },
                ];

                return (
                  <g>
                    {corners.map((c) => (
                      <rect
                        key={c.key}
                        x={c.x - hSize / 2}
                        y={c.y - hSize / 2}
                        width={hSize}
                        height={hSize}
                        rx={1.5 / zoom}
                        fill="#ffffff"
                        stroke="#3b6ea8"
                        strokeWidth={1.5 / zoom}
                        className="pointer-events-auto"
                        style={{ cursor: c.cursor }}
                        onPointerDown={(ev) =>
                          startResizeDrag(ev, singleSelectedInfo.id, c.key, singleSelectedInfo.rect)
                        }
                      />
                    ))}

                    {ports.map(({ side, pt }) => (
                      <circle
                        key={side}
                        cx={pt.x}
                        cy={pt.y}
                        r={pRadius}
                        fill="#3b6ea8"
                        stroke="#ffffff"
                        strokeWidth={1.6 / zoom}
                        className="pointer-events-auto cursor-crosshair opacity-85 hover:opacity-100"
                        onPointerDown={(ev) =>
                          startPortDrag(ev, singleSelectedInfo.id, side, pt)
                        }
                      >
                        <title>Drag from {side} port to connect</title>
                      </circle>
                    ))}

                    {drag?.kind === 'resize' && (
                      <g transform={`translate(${r.x + r.width / 2}, ${r.y + r.height + 18 / zoom})`}>
                        <rect
                          x={-36 / zoom}
                          y={-9 / zoom}
                          width={72 / zoom}
                          height={18 / zoom}
                          rx={5 / zoom}
                          fill="#1f2328"
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#ffffff"
                          fontSize={10 / zoom}
                          fontFamily="var(--font-mono)"
                        >
                          {drag.nextWidth}×{drag.nextHeight}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })()}

              {/* Selected Edge highlight & waypoint handles */}
              {selectedEdgeLayout && (
                <g>
                  {selectedEdgeLayout.paths.map((d, i) => (
                    <path
                      key={`se-${i}`}
                      d={d}
                      fill="none"
                      stroke="#3b6ea8"
                      strokeWidth={3.5 / zoom}
                      strokeOpacity={0.45}
                      strokeLinecap="round"
                    />
                  ))}
                  {/* Existing waypoints */}
                  {(selectedDocEdge?.waypoints ?? []).map((wp, idx) => {
                    const pt =
                      drag?.kind === 'waypoint' &&
                      drag.edgeId === selectedEdgeLayout.id &&
                      drag.waypointIndex === idx
                        ? drag.currentSvg
                        : wp;
                    return (
                      <circle
                        key={`wp-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={5 / zoom}
                        fill="#ffffff"
                        stroke="#3b6ea8"
                        strokeWidth={2 / zoom}
                        className="pointer-events-auto cursor-move"
                        onPointerDown={(ev) =>
                          startWaypointDrag(ev, selectedEdgeLayout.id, idx, pt)
                        }
                        onDoubleClick={(ev) => {
                          ev.stopPropagation();
                          void updateEdgeWaypoints(selectedEdgeLayout.id, undefined);
                        }}
                      >
                        <title>Drag waypoint · Double-click to reset routing</title>
                      </circle>
                    );
                  })}
                  {/* Draggable midpoint handle to insert first waypoint */}
                  {(!selectedDocEdge?.waypoints || selectedDocEdge.waypoints.length === 0) &&
                    selectedEdgeLayout.points.length >= 2 && (() => {
                      const pts = selectedEdgeLayout.points;
                      const midIdx = Math.floor((pts.length - 1) / 2);
                      const a = pts[midIdx];
                      const b = pts[midIdx + 1];
                      const mid =
                        drag?.kind === 'waypoint' &&
                        drag.edgeId === selectedEdgeLayout.id &&
                        drag.waypointIndex === -1
                          ? drag.currentSvg
                          : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
                      return (
                        <circle
                          cx={mid.x}
                          cy={mid.y}
                          r={5 / zoom}
                          fill="#ffffff"
                          stroke="#3b6ea8"
                          strokeWidth={1.8 / zoom}
                          className="pointer-events-auto cursor-move"
                          onPointerDown={(ev) =>
                            startWaypointDrag(ev, selectedEdgeLayout.id, -1, mid)
                          }
                        >
                          <title>Drag to bend connector</title>
                        </circle>
                      );
                    })()}
                </g>
              )}

              {/* Live connection preview line */}
              {drag?.kind === 'connect' && (() => {
                const targetInfo = drag.targetNodeId ? nodeInfoMap.get(drag.targetNodeId) : null;
                const endPt =
                  targetInfo && drag.targetPort
                    ? portPoint(targetInfo.rect, drag.targetPort)
                    : drag.currentSvg;
                return (
                  <g>
                    {targetInfo && (
                      <rect
                        x={targetInfo.rect.x - 4}
                        y={targetInfo.rect.y - 4}
                        width={targetInfo.rect.width + 8}
                        height={targetInfo.rect.height + 8}
                        rx={10}
                        fill="#3b6ea8"
                        fillOpacity={0.08}
                        stroke="#3b6ea8"
                        strokeWidth={1.6 / zoom}
                      />
                    )}
                    <line
                      x1={drag.startPoint.x}
                      y1={drag.startPoint.y}
                      x2={endPt.x}
                      y2={endPt.y}
                      stroke="#3b6ea8"
                      strokeWidth={1.8 / zoom}
                      strokeDasharray={`${5 / zoom} ${3.5 / zoom}`}
                    />
                    <circle
                      cx={endPt.x}
                      cy={endPt.y}
                      r={5 / zoom}
                      fill="#3b6ea8"
                      stroke="#ffffff"
                      strokeWidth={1.5 / zoom}
                    />
                  </g>
                );
              })()}

              {/* Magnetic alignment snap guides */}
              {snapGuides.map((g, idx) =>
                g.orientation === 'v' ? (
                  <line
                    key={`sg-${idx}`}
                    x1={g.position}
                    y1={g.from}
                    x2={g.position}
                    y2={g.to}
                    stroke="#c2410c"
                    strokeWidth={1.1 / zoom}
                    strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                  />
                ) : (
                  <line
                    key={`sg-${idx}`}
                    x1={g.from}
                    y1={g.position}
                    x2={g.to}
                    y2={g.position}
                    stroke="#c2410c"
                    strokeWidth={1.1 / zoom}
                    strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                  />
                ),
              )}

              {/* Live move delta readout */}
              {drag?.kind === 'move' && drag.moved && (
                <g
                  transform={`translate(${drag.origAnchorRect.x + drag.dx + drag.origAnchorRect.width / 2}, ${drag.origAnchorRect.y + drag.dy - 14 / zoom})`}
                >
                  <rect
                    x={-38 / zoom}
                    y={-9 / zoom}
                    width={76 / zoom}
                    height={18 / zoom}
                    rx={5 / zoom}
                    fill="#1f2328"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#ffffff"
                    fontSize={9.5 / zoom}
                    fontFamily="var(--font-mono)"
                  >
                    {drag.dx >= 0 ? `+${drag.dx}` : drag.dx}, {drag.dy >= 0 ? `+${drag.dy}` : drag.dy}
                  </text>
                </g>
              )}

              {/* Marquee box */}
              {drag?.kind === 'marquee' && (
                <rect
                  x={Math.min(drag.startSvg.x, drag.currentSvg.x)}
                  y={Math.min(drag.startSvg.y, drag.currentSvg.y)}
                  width={Math.abs(drag.currentSvg.x - drag.startSvg.x)}
                  height={Math.abs(drag.currentSvg.y - drag.startSvg.y)}
                  fill="#3b6ea8"
                  fillOpacity={0.1}
                  stroke="#3b6ea8"
                  strokeWidth={1.2 / zoom}
                />
              )}
            </svg>
          </div>
        </div>
      )}

      {/* Floating Bottom Controls */}
      <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 z-10 flex items-center justify-between">
        <div className="pointer-events-auto hidden items-center gap-2 rounded-lg border border-[#e7e5e0] bg-white/90 px-2.5 py-1 text-[11px] text-[#6b7280] shadow-xs backdrop-blur-xs md:flex">
          <span>Drag to move</span>
          <span className="text-[#d1cfc9]">·</span>
          <span>Drag blue dots to connect</span>
          <span className="text-[#d1cfc9]">·</span>
          <span>Double-click macro to expand</span>
          <span className="text-[#d1cfc9]">·</span>
          <span>Alt disables snap</span>
        </div>

        <div className="pointer-events-auto ml-auto flex items-center gap-0.5 rounded-lg border border-[#e7e5e0] bg-white/95 p-0.5 shadow-xs backdrop-blur-xs">
          <button
            className="icon-btn !h-6 !w-6"
            title="Zoom out"
            onClick={() => zoomStep(-0.15)}
          >
            <Minus size={13} />
          </button>
          <button
            className="h-6 min-w-[44px] rounded px-1.5 font-mono text-[11px] text-[#1f2328] hover:bg-[#efede9]"
            title="Reset zoom to 100%"
            onClick={() => {
              const el = containerRef.current;
              if (!el || !layout) return;
              const r = el.getBoundingClientRect();
              setViewport(1, Math.round((r.width - layout.width) / 2), Math.round((r.height - layout.height) / 2));
            }}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            className="icon-btn !h-6 !w-6"
            title="Zoom in"
            onClick={() => zoomStep(0.15)}
          >
            <Plus size={13} />
          </button>
          <div className="mx-0.5 h-3.5 w-px bg-[#e7e5e0]" />
          <button
            className="icon-btn !h-6 !w-6"
            title="Fit diagram to view (Cmd+0)"
            onClick={fitToView}
          >
            <Maximize2 size={12} />
          </button>
        </div>
      </div>
    </div>
  );
};
