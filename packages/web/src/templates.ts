import {
  MACRO_CATALOG,
  type DiagramDocument,
  type DiagramNode,
  type MacroType,
} from '@magictable/schema';

export interface DiagramTemplate {
  id: string;
  name: string;
  description: string;
  document: DiagramDocument;
}

export const DIAGRAM_TEMPLATES: DiagramTemplate[] = [
  {
    id: 'blank',
    name: 'Blank Canvas',
    description: 'Clean single-stage canvas with an initial input and backbone block.',
    document: {
      version: '1.0',
      meta: {
        title: 'New Model Architecture',
        theme: 'academic-pastel',
        direction: 'BT',
        fontFamily: 'mono',
        padding: 36,
        stageGap: 64,
      },
      stages: [{ id: 'main', title: 'model architecture', order: 0, divider: 'none' }],
      nodes: [
        {
          id: 'input',
          kind: 'block',
          stage: 'main',
          label: 'Input Embeddings',
          subtitle: '$x \\in \\mathbb{R}^{T \\times d}$',
          role: 'prompt',
          layout: { row: 0, col: 0 },
        },
        {
          id: 'backbone',
          kind: 'macro',
          macroType: 'TransformerBlock',
          stage: 'main',
          label: 'Transformer Backbone',
          role: 'backbone',
          collapsed: true,
          params: {
            layers: 12,
            attention: 'GQA',
            norm: 'Pre-RMSNorm',
            ffn: 'SwiGLU',
            residual: true,
          },
          layout: { row: 1, col: 0 },
        },
        {
          id: 'output',
          kind: 'block',
          stage: 'main',
          label: 'Prediction Head',
          role: 'action',
          layout: { row: 2, col: 0 },
        },
      ],
      edges: [
        {
          id: 'e1',
          from: 'input',
          to: 'backbone',
          fromPort: 'top',
          toPort: 'bottom',
          style: 'solid',
          routing: 'orthogonal',
          arrow: 'end',
          labelPosition: 'mid',
          bundleCount: 1,
        },
        {
          id: 'e2',
          from: 'backbone',
          to: 'output',
          fromPort: 'top',
          toPort: 'bottom',
          style: 'solid',
          routing: 'orthogonal',
          arrow: 'end',
          labelPosition: 'mid',
          bundleCount: 1,
        },
      ],
    },
  },
  {
    id: 'dual-stage-vla',
    name: 'Pre-training / Inference Split',
    description: 'Two-stage dashed divider layout inspired by π0.5 VLA figures.',
    document: {
      version: '1.0',
      meta: {
        title: 'Dual-Stage Multimodal Model',
        theme: 'academic-pastel',
        direction: 'BT',
        fontFamily: 'mono',
        padding: 36,
        stageGap: 60,
      },
      stages: [
        { id: 'pretrain', title: 'pre-training', order: 0, divider: 'none' },
        { id: 'inference', title: 'post-training & inference', order: 1, divider: 'dashed' },
      ],
      nodes: [
        {
          id: 'vis_enc',
          kind: 'trapezoid',
          stage: 'pretrain',
          direction: 'up',
          taperRatio: 0.65,
          count: 2,
          itemGap: 10,
          label: 'Vision Enc',
          role: 'vision',
          layout: { row: 0, col: 0, width: 170, height: 38 },
        },
        {
          id: 'vlm',
          kind: 'macro',
          macroType: 'VLMBackbone',
          stage: 'pretrain',
          label: 'Pre-trained Backbone',
          subtitle: 'Vision + LLM',
          role: 'backbone',
          collapsed: true,
          params: { tokenRows: 2, tokenCount: 12, splitAt: 0 },
          layout: { row: 1, col: 0, width: 340, height: 92 },
        },
        {
          id: 'targets',
          kind: 'pill_stack',
          stage: 'pretrain',
          sideLabelPosition: 'left',
          rowHeight: 26,
          rowGap: 6,
          items: [
            { sideLabel: 'text', label: '"predict next token"', role: 'prompt' },
            { sideLabel: 'actions', tokens: [-12, 8, 34, -5], role: 'action' },
          ],
          layout: { row: 2, col: 0 },
        },
        {
          id: 'policy',
          kind: 'macro',
          macroType: 'VLMBackbone',
          stage: 'inference',
          label: 'Fine-tuned Policy',
          role: 'backbone',
          collapsed: true,
          params: { tokenRows: 2, tokenCount: 10, splitAt: 0.65, splitStyle: 'zigzag' },
          layout: { row: 1, col: 0, width: 320, height: 92 },
        },
        {
          id: 'expert',
          kind: 'macro',
          macroType: 'ActionExpert',
          stage: 'inference',
          label: 'action expert',
          subtitle: '(300M)',
          role: 'expert',
          collapsed: true,
          params: { paramsLabel: '300M', tokenCount: 4, conditioning: 'KV-Cache', objective: 'Flow Matching' },
          layout: {
            anchorTo: { nodeId: 'policy', position: 'overlap-right', offsetX: 20 },
            width: 140,
            height: 128,
          },
        },
      ],
      edges: [
        {
          id: 'e_v_vlm',
          from: 'vis_enc',
          to: 'vlm',
          fromPort: 'top',
          toPort: 'bottom',
          style: 'solid',
          routing: 'vertical',
          arrow: 'end',
          labelPosition: 'mid',
          bundleCount: 1,
        },
        {
          id: 'e_vlm_t',
          from: 'vlm',
          to: 'targets',
          fromPort: 'top',
          toPort: 'bottom',
          style: 'solid',
          routing: 'vertical',
          arrow: 'end',
          labelPosition: 'mid',
          bundleCount: 1,
        },
      ],
    },
  },
  {
    id: 'transformer-block',
    name: 'Expanded Transformer + Mask',
    description: 'Detailed Transformer layer with Pre-RMSNorm, GQA, and Causal Mask.',
    document: {
      version: '1.0',
      meta: {
        title: 'Transformer Layer Study',
        theme: 'academic-pastel',
        direction: 'BT',
        fontFamily: 'mono',
        padding: 36,
        stageGap: 64,
      },
      stages: [{ id: 'main', title: 'Transformer Block ($N\\times$)', order: 0, divider: 'none' }],
      nodes: [
        {
          id: 'tokens',
          kind: 'token_strip',
          stage: 'main',
          rows: 1,
          tokenCount: 5,
          tokens: ['$x_1$', '$x_2$', '$x_3$', '$x_4$'],
          role: 'prompt',
          orientation: 'horizontal',
          layout: { row: 0, col: 0 },
        },
        {
          id: 'tx',
          kind: 'macro',
          macroType: 'TransformerBlock',
          stage: 'main',
          label: 'Transformer Layer',
          role: 'backbone',
          collapsed: false,
          params: {
            layers: 24,
            attention: 'GQA',
            norm: 'Pre-RMSNorm',
            ffn: 'SwiGLU',
            residual: true,
          },
          layout: { row: 1, col: 0 },
        },
        {
          id: 'mask',
          kind: 'matrix_grid',
          stage: 'main',
          matrixType: 'causal',
          rows: 5,
          cols: 5,
          label: 'Causal Mask',
          role: 'attention',
          layout: {
            anchorTo: { nodeId: 'tx', position: 'right', gap: 24, align: 'center' },
          },
        },
      ],
      edges: [
        {
          id: 'e1',
          from: 'tokens',
          to: 'tx',
          fromPort: 'top',
          toPort: 'bottom',
          style: 'solid',
          routing: 'orthogonal',
          arrow: 'end',
          labelPosition: 'mid',
          bundleCount: 1,
        },
        {
          id: 'e2',
          from: 'mask',
          to: 'tx',
          fromPort: 'left',
          toPort: 'right',
          style: 'dashed',
          routing: 'straight',
          arrow: 'end',
          labelPosition: 'mid',
          bundleCount: 1,
        },
      ],
    },
  },
];

export function nextUniqueId(prefix: string, existingIds: Set<string>): string {
  const base = prefix.toLowerCase().replace(/[^a-z0-9_]/g, '_');
  let i = 1;
  while (existingIds.has(`${base}_${i}`)) i++;
  return `${base}_${i}`;
}

export function createNodeFromPalette(
  kind: DiagramNode['kind'],
  existingNodes: DiagramNode[],
  opts?: {
    macroType?: MacroType;
    stage?: string;
    x?: number;
    y?: number;
    imageSrc?: string;
    imageLabel?: string;
  },
): DiagramNode {
  const existingIds = new Set(existingNodes.map((n) => n.id));
  const stage = opts?.stage;
  const maxRow = existingNodes
    .filter((n) => !stage || n.stage === stage)
    .reduce((m, n) => Math.max(m, n.layout?.row ?? 0), -1);

  const layout =
    opts?.x !== undefined && opts?.y !== undefined
      ? { x: Math.round(opts.x / 4) * 4, y: Math.round(opts.y / 4) * 4, pinned: true }
      : { row: maxRow + 1, col: 0 };

  if (kind === 'macro') {
    const mt: MacroType = opts?.macroType ?? 'TransformerBlock';
    const def = MACRO_CATALOG[mt];
    return {
      id: nextUniqueId(mt, existingIds),
      kind: 'macro',
      macroType: mt,
      stage,
      label: def.displayName,
      role: def.defaultRole,
      collapsed: true,
      params: { ...def.defaultParams },
      layout,
    };
  }

  switch (kind) {
    case 'block':
      return {
        id: nextUniqueId('block', existingIds),
        kind: 'block',
        stage,
        label: 'Module Block',
        subtitle: 'Linear / Norm',
        role: 'backbone',
        layout,
      };
    case 'trapezoid':
      return {
        id: nextUniqueId('enc', existingIds),
        kind: 'trapezoid',
        stage,
        direction: 'up',
        taperRatio: 0.66,
        label: 'Encoder',
        role: 'vision',
        layout,
      };
    case 'token_strip':
      return {
        id: nextUniqueId('tokens', existingIds),
        kind: 'token_strip',
        stage,
        rows: 1,
        tokenCount: 5,
        tokens: ['t1', 't2', 't3', 't4'],
        role: 'action',
        orientation: 'horizontal',
        layout,
      };
    case 'pill_stack':
      return {
        id: nextUniqueId('pills', existingIds),
        kind: 'pill_stack',
        stage,
        sideLabelPosition: 'left',
        rowHeight: 26,
        rowGap: 6,
        items: [
          { sideLabel: 'prompt', label: '"describe the scene"', role: 'prompt' },
          { sideLabel: 'actions', tokens: [12, -4, 38, 105], role: 'action' },
        ],
        layout,
      };
    case 'matrix_grid':
      return {
        id: nextUniqueId('mask', existingIds),
        kind: 'matrix_grid',
        stage,
        matrixType: 'causal',
        rows: 5,
        cols: 5,
        label: 'Causal Mask',
        role: 'attention',
        layout,
      };
    case 'operator':
      return {
        id: nextUniqueId('op', existingIds),
        kind: 'operator',
        stage,
        symbol: '+',
        shape: 'circle',
        role: 'overlay',
        layout,
      };
    case 'image':
      return {
        id: nextUniqueId('img', existingIds),
        kind: 'image',
        stage,
        src: opts?.imageSrc,
        caption: opts?.imageLabel ?? 'input image',
        fallbackLabel: opts?.imageLabel ?? 'img',
        aspectRatio: 1.25,
        layout,
      };
    case 'image_strip':
      return {
        id: nextUniqueId('imgs', existingIds),
        kind: 'image_strip',
        stage,
        itemWidth: 64,
        itemHeight: 48,
        gap: 8,
        caption: 'multi-view observations',
        images: [
          { fallbackLabel: 'cam 1' },
          { fallbackLabel: 'cam 2' },
          { fallbackLabel: 'cam 3' },
        ],
        layout,
      };
    case 'group':
      return {
        id: nextUniqueId('group', existingIds),
        kind: 'group',
        stage,
        label: 'Module Group',
        role: 'surface',
        dashed: true,
        padding: 18,
        labelPosition: 'top-center',
        layout,
      };
    case 'label':
      return {
        id: nextUniqueId('label', existingIds),
        kind: 'label',
        stage,
        label: 'annotation $x_t$',
        align: 'center',
        layout,
      };
  }
}
