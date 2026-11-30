import { z } from 'zod';

export const SemanticRoleSchema = z.enum([
  'backbone',
  'vision',
  'prompt',
  'action',
  'caption',
  'bbox',
  'expert',
  'surface',
  'overlay',
  'attention',
  'norm',
  'accent',
  'neutral',
]);

export const ThemeIdSchema = z.enum([
  'academic-pastel',
  'neurips-clean',
  'monochrome-ink',
  'warm-notebook',
]);

export const FlowDirectionSchema = z.enum(['BT', 'TB', 'LR', 'RL']);

export const PortSideSchema = z.enum(['top', 'bottom', 'left', 'right', 'auto']);

export const NodeStyleOverrideSchema = z
  .object({
    fill: z.string().optional(),
    stroke: z.string().optional(),
    textColor: z.string().optional(),
    subtextColor: z.string().optional(),
    pillFill: z.string().optional(),
    pillStroke: z.string().optional(),
    dashed: z.boolean().optional(),
    dashArray: z.string().optional(),
    strokeWidth: z.number().positive().optional(),
    radius: z.number().min(0).optional(),
    opacity: z.number().min(0).max(1).optional(),
    zIndex: z.number().int().optional(),
    fontFamily: z.enum(['mono', 'sans']).optional(),
    fontSize: z.number().positive().optional(),
    fontWeight: z.union([z.number(), z.string()]).optional(),
  })
  .optional();

export const InspectMetadataSchema = z
  .object({
    tensorShape: z.string().optional(),
    paramsSummary: z.string().optional(),
    sourceRef: z.string().optional(),
    hyperparameters: z
      .record(z.union([z.string(), z.number(), z.boolean()]))
      .optional(),
    notes: z.string().optional(),
  })
  .optional();

export const AnchorSpecSchema = z.object({
  nodeId: z.string().min(1),
  position: z.enum([
    'above',
    'below',
    'left',
    'right',
    'overlap-right',
    'overlap-left',
    'overlap-center',
  ]),
  gap: z.number().optional(),
  offsetX: z.number().optional(),
  offsetY: z.number().optional(),
  align: z.enum(['start', 'center', 'end']).optional(),
});

export const NodeLayoutSchema = z
  .object({
    /** Logical row index inside stage (higher row = further along flow direction, or explicit grid) */
    row: z.number().int().optional(),
    /** Logical column index inside stage */
    col: z.number().int().optional(),
    colSpan: z.number().int().positive().optional(),
    order: z.number().optional(),
    align: z.enum(['left', 'center', 'right']).optional(),
    /** Optional explicit width/height in px */
    width: z.number().positive().optional(),
    height: z.number().positive().optional(),
    /** Explicit canvas coordinates (set on manual drag or exact positioning) */
    x: z.number().optional(),
    y: z.number().optional(),
    /** Relative placement against another node (auto-layout resolves this cleanly) */
    anchorTo: AnchorSpecSchema.optional(),
    /** When true, auto-layout keeps explicit x/y unless clearOverrides is requested */
    pinned: z.boolean().optional(),
    /** Manual nudge (px) applied on top of the auto-layout result; inherited by anchored nodes and children */
    dx: z.number().optional(),
    dy: z.number().optional(),
  })
  .optional();

const BaseNodeFields = {
  id: z.string().min(1),
  stage: z.string().optional(),
  parentId: z.string().optional(),
  label: z.string().optional(),
  subtitle: z.string().optional(),
  role: SemanticRoleSchema.optional(),
  style: NodeStyleOverrideSchema,
  inspect: InspectMetadataSchema,
  layout: NodeLayoutSchema,
};

export const BlockNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('block'),
  badge: z.string().optional(),
  stackDepth: z.number().int().min(1).max(4).optional(),
  alignText: z.enum(['left', 'center', 'right']).optional(),
});

export const TrapezoidNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('trapezoid'),
  direction: z.enum(['up', 'down', 'left', 'right']).default('up'),
  taperRatio: z.number().min(0.3).max(0.95).default(0.66),
  count: z.number().int().min(1).max(8).optional(),
  itemGap: z.number().min(2).max(40).optional(),
});

export const TokenStripNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('token_strip'),
  rows: z.number().int().min(1).max(4).default(2),
  tokenCount: z.number().int().min(2).max(24).default(12),
  tokens: z.array(z.union([z.string(), z.number()])).optional(),
  overlayLabel: z.string().optional(),
  overlaySubtitle: z.string().optional(),
  overlayRole: SemanticRoleSchema.optional(),
  splitAt: z.number().min(0.1).max(0.9).optional(),
  splitStyle: z.enum(['solid', 'dashed', 'zigzag']).optional(),
  orientation: z.enum(['horizontal', 'vertical']).default('horizontal'),
  pillWidth: z.number().positive().optional(),
  pillHeight: z.number().positive().optional(),
});

export const PillStackItemSchema = z.object({
  id: z.string().optional(),
  label: z.string().optional(),
  tokens: z.array(z.union([z.string(), z.number()])).optional(),
  sideLabel: z.string().optional(),
  role: SemanticRoleSchema.optional(),
  dashed: z.boolean().optional(),
  fill: z.string().optional(),
  pillFill: z.string().optional(),
  textColor: z.string().optional(),
});

export const PillStackNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('pill_stack'),
  items: z.array(PillStackItemSchema).min(1),
  sideLabelPosition: z.enum(['left', 'right', 'none']).default('left'),
  rowHeight: z.number().positive().default(28),
  rowGap: z.number().min(0).default(6),
  sideLabelWidth: z.number().positive().optional(),
  pillWidth: z.number().positive().optional(),
});

export const MatrixGridNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('matrix_grid'),
  matrixType: z
    .enum(['causal', 'bidirectional', 'block_causal', 'diagonal', 'custom', 'table'])
    .default('causal'),
  rows: z.number().int().min(1).max(16).default(5),
  cols: z.number().int().min(1).max(16).default(5),
  blockSize: z.number().int().min(1).max(8).optional(),
  cells: z.array(z.array(z.union([z.number(), z.string(), z.boolean()]))).optional(),
  rowLabels: z.array(z.string()).optional(),
  colLabels: z.array(z.string()).optional(),
  cellSize: z.number().positive().optional(),
});

export const OperatorNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('operator'),
  symbol: z.string().default('+'),
  shape: z.enum(['circle', 'pill']).default('circle'),
});

export const ImageItemSchema = z.object({
  src: z.string().optional(),
  caption: z.string().optional(),
  fallbackLabel: z.string().optional(),
  tint: z.string().optional(),
});

export const ImageNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('image'),
  src: z.string().optional(),
  fallbackLabel: z.string().optional(),
  caption: z.string().optional(),
  aspectRatio: z.number().positive().default(1.25),
});

export const ImageStripNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('image_strip'),
  images: z.array(ImageItemSchema).min(1).max(8),
  caption: z.string().optional(),
  itemWidth: z.number().positive().default(70),
  itemHeight: z.number().positive().default(52),
  gap: z.number().min(0).default(10),
});

export const GroupNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('group'),
  padding: z.number().min(4).default(18),
  labelPosition: z.enum(['top-left', 'top-center', 'bottom-center']).default('top-center'),
  dashed: z.boolean().default(true),
  children: z.array(z.string()).optional(),
});

export const LabelNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('label'),
  align: z.enum(['left', 'center', 'right']).default('center'),
});

export const MacroTypeSchema = z.enum([
  'TransformerBlock',
  'VLMBackbone',
  'MoELayer',
  'ActionExpert',
  'ResNetBlock',
  'ViTPatchify',
  'UNetStage',
  'MLPBlock',
  'DiTBlock',
  'DiffusionFlow',
  'VAEEncDec',
]);

export const MacroNodeSchema = z.object({
  ...BaseNodeFields,
  kind: z.literal('macro'),
  macroType: MacroTypeSchema,
  collapsed: z.boolean().default(true),
  params: z.record(z.unknown()).default({}),
});

export const DiagramNodeSchema = z.discriminatedUnion('kind', [
  BlockNodeSchema,
  TrapezoidNodeSchema,
  TokenStripNodeSchema,
  PillStackNodeSchema,
  MatrixGridNodeSchema,
  OperatorNodeSchema,
  ImageNodeSchema,
  ImageStripNodeSchema,
  GroupNodeSchema,
  LabelNodeSchema,
  MacroNodeSchema,
]);

export const WaypointSchema = z.object({
  x: z.number(),
  y: z.number(),
});

export const DiagramEdgeSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  fromPort: PortSideSchema.default('auto'),
  toPort: PortSideSchema.default('auto'),
  /** Normalized offset along the port face in [-0.9, 0.9] (0 = center) */
  fromOffset: z.number().min(-0.95).max(0.95).optional(),
  toOffset: z.number().min(-0.95).max(0.95).optional(),
  label: z.string().optional(),
  labelPosition: z.enum(['mid', 'start', 'end']).default('mid'),
  style: z.enum(['solid', 'dashed', 'dotted']).default('solid'),
  routing: z
    .enum(['orthogonal', 'straight', 'curved', 'vertical', 'horizontal'])
    .default('orthogonal'),
  arrow: z.enum(['end', 'start', 'both', 'none']).default('end'),
  bundleCount: z.number().int().min(1).max(8).default(1),
  bundleSpread: z.number().positive().optional(),
  /** Optional explicit orthogonal detour offset in px for wrap-around edges */
  detour: z.number().optional(),
  waypoints: z.array(WaypointSchema).optional(),
  color: z.string().optional(),
  strokeWidth: z.number().positive().optional(),
  zIndex: z.number().int().optional(),
  inspect: z
    .object({
      tensorShape: z.string().optional(),
      notes: z.string().optional(),
    })
    .optional(),
});

export const StageSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  order: z.number().int().default(0),
  direction: FlowDirectionSchema.optional(),
  divider: z.enum(['dashed', 'solid', 'none']).default('dashed'),
  minWidth: z.number().positive().optional(),
  padding: z.number().min(0).optional(),
});

export const DiagramMetaSchema = z.object({
  title: z.string().default('Untitled Model Architecture'),
  description: z.string().optional(),
  theme: ThemeIdSchema.default('academic-pastel'),
  direction: FlowDirectionSchema.default('BT'),
  fontFamily: z.enum(['mono', 'sans']).optional(),
  padding: z.number().min(8).default(36),
  background: z.string().optional(),
  stageGap: z.number().min(16).default(64),
});

export const DiagramDocumentSchema = z.object({
  version: z.literal('1.0').default('1.0'),
  meta: DiagramMetaSchema.default({}),
  stages: z.array(StageSchema).default([]),
  nodes: z.array(DiagramNodeSchema).default([]),
  edges: z.array(DiagramEdgeSchema).default([]),
});

export type ThemeIdType = z.infer<typeof ThemeIdSchema>;
export type FlowDirection = z.infer<typeof FlowDirectionSchema>;
export type PortSide = z.infer<typeof PortSideSchema>;
export type NodeStyleOverride = z.infer<typeof NodeStyleOverrideSchema>;
export type InspectMetadata = z.infer<typeof InspectMetadataSchema>;
export type AnchorSpec = z.infer<typeof AnchorSpecSchema>;
export type NodeLayout = z.infer<typeof NodeLayoutSchema>;
export type BlockNode = z.infer<typeof BlockNodeSchema>;
export type TrapezoidNode = z.infer<typeof TrapezoidNodeSchema>;
export type TokenStripNode = z.infer<typeof TokenStripNodeSchema>;
export type PillStackItem = z.infer<typeof PillStackItemSchema>;
export type PillStackNode = z.infer<typeof PillStackNodeSchema>;
export type MatrixGridNode = z.infer<typeof MatrixGridNodeSchema>;
export type OperatorNode = z.infer<typeof OperatorNodeSchema>;
export type ImageNode = z.infer<typeof ImageNodeSchema>;
export type ImageStripNode = z.infer<typeof ImageStripNodeSchema>;
export type GroupNode = z.infer<typeof GroupNodeSchema>;
export type LabelNode = z.infer<typeof LabelNodeSchema>;
export type MacroType = z.infer<typeof MacroTypeSchema>;
export type MacroNode = z.infer<typeof MacroNodeSchema>;
export type DiagramNode = z.infer<typeof DiagramNodeSchema>;
export type DiagramEdge = z.infer<typeof DiagramEdgeSchema>;
export type Stage = z.infer<typeof StageSchema>;
export type DiagramMeta = z.infer<typeof DiagramMetaSchema>;
export type DiagramDocument = z.infer<typeof DiagramDocumentSchema>;
