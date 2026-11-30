import type {
  DiagramDocument,
  DiagramEdge,
  DiagramNode,
  MacroDefinition,
  SemanticRole,
  Stage,
  ThemeId,
} from '@magictable/schema';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface LayoutNodeInfo {
  id: string;
  node: DiagramNode;
  rect: Rect;
  zIndex: number;
  fromMacroId?: string;
  isExpandedMacroWrapper?: boolean;
}

export interface LayoutEdgeInfo {
  id: string;
  edge: DiagramEdge;
  paths: string[];
  points: Point[];
  labelPoint?: Point;
  zIndex: number;
  fromMacroId?: string;
}

export interface LayoutStageInfo {
  id: string;
  stage: Stage;
  rect: Rect;
  titlePoint?: Point;
  dividerLine?: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    style: 'dashed' | 'solid';
  };
}

export interface LayoutDiagnostic {
  severity: 'warning' | 'error';
  code: 'OVERLAP' | 'LABEL_CLIP' | 'DANGLING_EDGE' | 'ANCHOR_MISSING';
  message: string;
  nodeIds?: string[];
  edgeId?: string;
}

export interface LayoutSnapshot {
  width: number;
  height: number;
  nodes: LayoutNodeInfo[];
  edges: LayoutEdgeInfo[];
  stages: LayoutStageInfo[];
  diagnostics: LayoutDiagnostic[];
}

export interface DiagramFileInfo {
  path: string;
  absolutePath: string;
  name: string;
  title: string;
  theme: string;
  nodeCount: number;
  updatedAt: string;
}

export interface DiagramFileResponse {
  path: string;
  absolutePath: string;
  document: DiagramDocument;
  svg: string;
  layout: LayoutSnapshot;
}

export interface RenderPreviewResponse {
  svg: string;
  layout: LayoutSnapshot;
}

export interface PrimitiveCatalogItem {
  kind: string;
  displayName: string;
  description: string;
}

export interface ThemeCatalogItem {
  id: ThemeId;
  name: string;
  description: string;
  roles: SemanticRole[];
}

export interface ComponentCatalog {
  primitives: PrimitiveCatalogItem[];
  macros: MacroDefinition[];
  themes: ThemeCatalogItem[];
}

export interface WsDiagramEvent {
  type: 'connected' | 'diagram:changed';
  workspaceDir?: string;
  event?: 'add' | 'change' | 'unlink';
  path?: string;
  absolutePath?: string;
  timestamp?: number;
}

export interface SnapGuide {
  orientation: 'v' | 'h';
  position: number;
  from: number;
  to: number;
}
