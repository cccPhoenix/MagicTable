import type { SemanticRole } from './themes.js';
import type { DiagramEdge, DiagramNode, MacroNode, MacroType } from './types.js';

export interface MacroParamField {
  name: string;
  type: 'number' | 'string' | 'boolean' | 'enum';
  label: string;
  defaultValue: unknown;
  options?: string[];
  min?: number;
  max?: number;
  description: string;
}

export interface MacroDefinition {
  macroType: MacroType;
  category: 'llm-vla' | 'vision-backbone' | 'diffusion-gen';
  displayName: string;
  description: string;
  defaultRole: SemanticRole;
  defaultParams: Record<string, unknown>;
  paramSchema: MacroParamField[];
}

export interface ExpandedMacroGraph {
  /** Outer wrapper node (group or specialized primitive) */
  wrapper: DiagramNode;
  /** Internal child nodes positioned relative to the macro */
  children: DiagramNode[];
  /** Internal edges connecting child nodes */
  edges: DiagramEdge[];
  /** Entry node ID (where incoming edges to the macro can attach conceptually) */
  entryNodeId: string;
  /** Exit node ID (where outgoing edges from the macro can attach conceptually) */
  exitNodeId: string;
}

export const MACRO_CATALOG: Record<MacroType, MacroDefinition> = {
  TransformerBlock: {
    macroType: 'TransformerBlock',
    category: 'llm-vla',
    displayName: 'Transformer Block',
    description:
      'Configurable Transformer layer stack with Norm, Self/Cross/GQA Attention, FFN/SwiGLU/MoE, and residual skip paths.',
    defaultRole: 'backbone',
    defaultParams: {
      layers: 12,
      attention: 'GQA',
      norm: 'Pre-RMSNorm',
      ffn: 'SwiGLU',
      residual: true,
    },
    paramSchema: [
      {
        name: 'layers',
        type: 'number',
        label: 'Layers (N×)',
        defaultValue: 12,
        min: 1,
        max: 256,
        description: 'Number of repeated Transformer blocks',
      },
      {
        name: 'attention',
        type: 'enum',
        label: 'Attention',
        defaultValue: 'GQA',
        options: ['Causal MHA', 'GQA', 'Bidirectional', 'Cross-Attn', 'MLA'],
        description: 'Attention mechanism variant',
      },
      {
        name: 'norm',
        type: 'enum',
        label: 'Normalization',
        defaultValue: 'Pre-RMSNorm',
        options: ['Pre-RMSNorm', 'Pre-LayerNorm', 'Post-LayerNorm'],
        description: 'Normalization type and placement',
      },
      {
        name: 'ffn',
        type: 'enum',
        label: 'Feed-Forward',
        defaultValue: 'SwiGLU',
        options: ['SwiGLU', 'MLP', 'MoE'],
        description: 'Feed-forward sublayer type',
      },
      {
        name: 'residual',
        type: 'boolean',
        label: 'Residual Skips',
        defaultValue: true,
        description: 'Show residual addition connections when expanded',
      },
    ],
  },

  VLMBackbone: {
    macroType: 'VLMBackbone',
    category: 'llm-vla',
    displayName: 'VLM / VLA Backbone',
    description:
      'Multimodal token-sequence backbone featuring dual token strips, centered title overlay banner, and optional phase split.',
    defaultRole: 'backbone',
    defaultParams: {
      tokenRows: 2,
      tokenCount: 14,
      splitAt: 0,
      splitStyle: 'zigzag',
      visionTokens: true,
    },
    paramSchema: [
      {
        name: 'tokenRows',
        type: 'number',
        label: 'Token Rows',
        defaultValue: 2,
        min: 1,
        max: 3,
        description: 'Number of token strip rows around the banner',
      },
      {
        name: 'tokenCount',
        type: 'number',
        label: 'Tokens per Row',
        defaultValue: 14,
        min: 4,
        max: 24,
        description: 'Number of pill slots rendered across the backbone width',
      },
      {
        name: 'splitAt',
        type: 'number',
        label: 'Split Position (0=off)',
        defaultValue: 0,
        min: 0,
        max: 0.9,
        description: 'Optional split ratio (0.1-0.9) for multi-segment attention/prefix split',
      },
      {
        name: 'splitStyle',
        type: 'enum',
        label: 'Split Style',
        defaultValue: 'zigzag',
        options: ['zigzag', 'dashed', 'solid'],
        description: 'Visual style of the internal backbone split',
      },
      {
        name: 'visionTokens',
        type: 'boolean',
        label: 'Show Vision+Text Fusion',
        defaultValue: true,
        description: 'Include multimodal token fusion stage when expanded',
      },
    ],
  },

  MoELayer: {
    macroType: 'MoELayer',
    category: 'llm-vla',
    displayName: 'Mixture of Experts (MoE)',
    description:
      'Sparse Mixture-of-Experts FFN with gating router, top-k active experts, and optional always-on shared expert.',
    defaultRole: 'expert',
    defaultParams: {
      experts: 8,
      topK: 2,
      sharedExperts: 1,
      router: 'Top-k Gate',
    },
    paramSchema: [
      {
        name: 'experts',
        type: 'number',
        label: 'Total Experts (E)',
        defaultValue: 8,
        min: 2,
        max: 256,
        description: 'Total number of routed experts',
      },
      {
        name: 'topK',
        type: 'number',
        label: 'Active Top-k',
        defaultValue: 2,
        min: 1,
        max: 16,
        description: 'Number of active experts per token',
      },
      {
        name: 'sharedExperts',
        type: 'number',
        label: 'Shared Experts',
        defaultValue: 1,
        min: 0,
        max: 4,
        description: 'Always-active shared experts (0 to hide)',
      },
      {
        name: 'router',
        type: 'string',
        label: 'Router Label',
        defaultValue: 'Top-k Gate',
        description: 'Label shown on the routing gate block',
      },
    ],
  },

  ActionExpert: {
    macroType: 'ActionExpert',
    category: 'llm-vla',
    displayName: 'Action Expert (Flow / Diffusion)',
    description:
      'Paper-style continuous action expert module with outer frame, inner token rows, center label banner, and denoising flow.',
    defaultRole: 'expert',
    defaultParams: {
      paramsLabel: '300M',
      tokenCount: 4,
      conditioning: 'KV-Cache',
      objective: 'Flow Matching',
    },
    paramSchema: [
      {
        name: 'paramsLabel',
        type: 'string',
        label: 'Parameter Size',
        defaultValue: '300M',
        description: 'Parameter count shown in subtitle',
      },
      {
        name: 'tokenCount',
        type: 'number',
        label: 'Action Horizon Tokens',
        defaultValue: 4,
        min: 2,
        max: 10,
        description: 'Number of action token slots rendered inside the expert',
      },
      {
        name: 'conditioning',
        type: 'enum',
        label: 'Conditioning',
        defaultValue: 'KV-Cache',
        options: ['KV-Cache', 'Cross-Attn', 'AdaLN'],
        description: 'How backbone context conditions the action expert',
      },
      {
        name: 'objective',
        type: 'enum',
        label: 'Objective',
        defaultValue: 'Flow Matching',
        options: ['Flow Matching', 'DDPM', 'DDIM'],
        description: 'Continuous action generation objective',
      },
    ],
  },

  ResNetBlock: {
    macroType: 'ResNetBlock',
    category: 'vision-backbone',
    displayName: 'ResNet Residual Block',
    description:
      'Classic Basic or Bottleneck residual block with configurable normalization, activation, skip projection, and repeat count.',
    defaultRole: 'vision',
    defaultParams: {
      variant: 'Bottleneck',
      layers: 3,
      skip: 'Identity',
      activation: 'ReLU',
      norm: 'BatchNorm',
    },
    paramSchema: [
      {
        name: 'variant',
        type: 'enum',
        label: 'Block Variant',
        defaultValue: 'Bottleneck',
        options: ['Bottleneck', 'Basic'],
        description: '1×1-3×3-1×1 Bottleneck or 3×3-3×3 Basic block',
      },
      {
        name: 'layers',
        type: 'number',
        label: 'Repeat (N×)',
        defaultValue: 3,
        min: 1,
        max: 36,
        description: 'Number of stacked residual blocks',
      },
      {
        name: 'skip',
        type: 'enum',
        label: 'Skip Path',
        defaultValue: 'Identity',
        options: ['Identity', '1×1 Conv'],
        description: 'Shortcut branch type',
      },
      {
        name: 'activation',
        type: 'enum',
        label: 'Activation',
        defaultValue: 'ReLU',
        options: ['ReLU', 'GELU', 'SiLU'],
        description: 'Non-linearity used in block',
      },
      {
        name: 'norm',
        type: 'enum',
        label: 'Norm',
        defaultValue: 'BatchNorm',
        options: ['BatchNorm', 'GroupNorm', 'LayerNorm'],
        description: 'Normalization layer',
      },
    ],
  },

  ViTPatchify: {
    macroType: 'ViTPatchify',
    category: 'vision-backbone',
    displayName: 'ViT Patchify & Embed',
    description:
      'Patch extraction, linear projection, optional [CLS] token, and 2D positional embedding injection.',
    defaultRole: 'vision',
    defaultParams: {
      patchSize: 16,
      grid: '14×14',
      clsToken: true,
      posEmbed: '2D RoPE',
    },
    paramSchema: [
      {
        name: 'patchSize',
        type: 'number',
        label: 'Patch Size',
        defaultValue: 16,
        min: 4,
        max: 64,
        description: 'Square patch size in pixels',
      },
      {
        name: 'grid',
        type: 'string',
        label: 'Patch Grid',
        defaultValue: '14×14',
        description: 'Spatial token grid dimensions',
      },
      {
        name: 'clsToken',
        type: 'boolean',
        label: 'Include [CLS]',
        defaultValue: true,
        description: 'Prepend learnable class token',
      },
      {
        name: 'posEmbed',
        type: 'enum',
        label: 'Positional Embed',
        defaultValue: '2D RoPE',
        options: ['2D RoPE', 'Learnable', 'SinCos'],
        description: 'Positional encoding strategy',
      },
    ],
  },

  UNetStage: {
    macroType: 'UNetStage',
    category: 'vision-backbone',
    displayName: 'U-Net Encoder-Decoder',
    description:
      'Multi-scale U-Net encoder/decoder pyramid with bottleneck attention and skip connections.',
    defaultRole: 'backbone',
    defaultParams: {
      depth: 3,
      skipConnections: true,
      bottleneckAttn: true,
      baseChannels: 64,
    },
    paramSchema: [
      {
        name: 'depth',
        type: 'number',
        label: 'Levels',
        defaultValue: 3,
        min: 2,
        max: 5,
        description: 'Number of down/up resolution scales',
      },
      {
        name: 'skipConnections',
        type: 'boolean',
        label: 'Skip Connections',
        defaultValue: true,
        description: 'Connect encoder and decoder levels horizontally',
      },
      {
        name: 'bottleneckAttn',
        type: 'boolean',
        label: 'Bottleneck Attention',
        defaultValue: true,
        description: 'Include self-attention at lowest resolution',
      },
      {
        name: 'baseChannels',
        type: 'number',
        label: 'Base Channels',
        defaultValue: 64,
        min: 16,
        max: 512,
        description: 'Channel width at top level',
      },
    ],
  },

  MLPBlock: {
    macroType: 'MLPBlock',
    category: 'vision-backbone',
    displayName: 'MLP / FFN Block',
    description:
      'Configurable multi-layer perceptron / feed-forward projection block.',
    defaultRole: 'accent',
    defaultParams: {
      hiddenLayers: 2,
      activation: 'GELU',
      norm: 'LayerNorm',
      dropout: false,
    },
    paramSchema: [
      {
        name: 'hiddenLayers',
        type: 'number',
        label: 'Linear Layers',
        defaultValue: 2,
        min: 1,
        max: 6,
        description: 'Number of linear projections',
      },
      {
        name: 'activation',
        type: 'enum',
        label: 'Activation',
        defaultValue: 'GELU',
        options: ['GELU', 'SiLU', 'ReLU', 'SwiGLU'],
        description: 'Activation function',
      },
      {
        name: 'norm',
        type: 'enum',
        label: 'Normalization',
        defaultValue: 'LayerNorm',
        options: ['LayerNorm', 'RMSNorm', 'None'],
        description: 'Pre-normalization layer',
      },
      {
        name: 'dropout',
        type: 'boolean',
        label: 'Dropout',
        defaultValue: false,
        description: 'Show dropout step when expanded',
      },
    ],
  },

  DiTBlock: {
    macroType: 'DiTBlock',
    category: 'diffusion-gen',
    displayName: 'DiT Block (AdaLN-Zero)',
    description:
      'Diffusion Transformer block with timestep & class/text conditioning via AdaLN-Zero or Cross-Attention.',
    defaultRole: 'attention',
    defaultParams: {
      layers: 28,
      conditioning: 'AdaLN-Zero',
      heads: 16,
      ffn: 'MLP',
    },
    paramSchema: [
      {
        name: 'layers',
        type: 'number',
        label: 'Layers (N×)',
        defaultValue: 28,
        min: 1,
        max: 96,
        description: 'Number of DiT blocks',
      },
      {
        name: 'conditioning',
        type: 'enum',
        label: 'Conditioning',
        defaultValue: 'AdaLN-Zero',
        options: ['AdaLN-Zero', 'Cross-Attn', 'In-Context'],
        description: 'Conditioning modulation mechanism',
      },
      {
        name: 'heads',
        type: 'number',
        label: 'Heads',
        defaultValue: 16,
        min: 1,
        max: 128,
        description: 'Attention head count',
      },
      {
        name: 'ffn',
        type: 'enum',
        label: 'FFN Type',
        defaultValue: 'MLP',
        options: ['MLP', 'SwiGLU', 'MoE'],
        description: 'Pointwise feed-forward variant',
      },
    ],
  },

  DiffusionFlow: {
    macroType: 'DiffusionFlow',
    category: 'diffusion-gen',
    displayName: 'Diffusion / Flow-Matching Loop',
    description:
      'Iterative denoising or ODE flow-matching sampler transforming Gaussian noise into target latents or actions.',
    defaultRole: 'action',
    defaultParams: {
      objective: 'Flow Matching',
      steps: 10,
      solver: 'Euler ODE',
    },
    paramSchema: [
      {
        name: 'objective',
        type: 'enum',
        label: 'Objective',
        defaultValue: 'Flow Matching',
        options: ['Flow Matching', 'ε-prediction', 'v-prediction', 'x0-prediction'],
        description: 'Denoising parameterization',
      },
      {
        name: 'steps',
        type: 'number',
        label: 'Sampling Steps',
        defaultValue: 10,
        min: 1,
        max: 1000,
        description: 'Number of inference integration steps',
      },
      {
        name: 'solver',
        type: 'enum',
        label: 'Solver',
        defaultValue: 'Euler ODE',
        options: ['Euler ODE', 'DDIM', 'DPM-Solver', 'Heun'],
        description: 'Numerical solver used during inference',
      },
    ],
  },

  VAEEncDec: {
    macroType: 'VAEEncDec',
    category: 'diffusion-gen',
    displayName: 'VAE Encoder / Decoder',
    description:
      'Variational Autoencoder compressing pixel/sensor inputs into compact latents (with optional KL reparameterization).',
    defaultRole: 'surface',
    defaultParams: {
      mode: 'Autoencoder',
      latentDim: '4×32×32',
      kl: true,
    },
    paramSchema: [
      {
        name: 'mode',
        type: 'enum',
        label: 'Mode',
        defaultValue: 'Autoencoder',
        options: ['Autoencoder', 'Encoder', 'Decoder'],
        description: 'Render full VAE or encoder/decoder half',
      },
      {
        name: 'latentDim',
        type: 'string',
        label: 'Latent Shape',
        defaultValue: '4×32×32',
        description: 'Latent tensor shape label',
      },
      {
        name: 'kl',
        type: 'boolean',
        label: 'KL Reparameterize',
        defaultValue: true,
        description: 'Show μ, σ sampling step when expanded',
      },
    ],
  },
};

export function getMacroDefinition(macroType: MacroType): MacroDefinition {
  return MACRO_CATALOG[macroType];
}

export function resolveMacroParams(node: MacroNode): Record<string, unknown> {
  const def = MACRO_CATALOG[node.macroType];
  return {
    ...def.defaultParams,
    ...(node.params ?? {}),
  };
}

function pNum(params: Record<string, unknown>, key: string, fallback: number): number {
  const v = params[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function pStr(params: Record<string, unknown>, key: string, fallback: string): string {
  const v = params[key];
  return typeof v === 'string' && v.length > 0 ? v : fallback;
}

function pBool(params: Record<string, unknown>, key: string, fallback: boolean): boolean {
  const v = params[key];
  return typeof v === 'boolean' ? v : fallback;
}

export function getMacroSummarySubtitle(node: MacroNode): string {
  if (node.subtitle) return node.subtitle;
  const p = resolveMacroParams(node);
  switch (node.macroType) {
    case 'TransformerBlock':
      return `${pStr(p, 'norm', 'Pre-RMSNorm')} · ${pStr(p, 'attention', 'GQA')} · ${pStr(p, 'ffn', 'SwiGLU')}`;
    case 'VLMBackbone':
      return `${pNum(p, 'tokenCount', 14)} tokens · ${pNum(p, 'tokenRows', 2)} rows`;
    case 'MoELayer': {
      const shared = pNum(p, 'sharedExperts', 1);
      return `Top-${pNum(p, 'topK', 2)} / ${pNum(p, 'experts', 8)} Experts${shared > 0 ? ` + ${shared} Shared` : ''}`;
    }
    case 'ActionExpert':
      return `(${pStr(p, 'paramsLabel', '300M')})`;
    case 'ResNetBlock':
      return `${pStr(p, 'variant', 'Bottleneck')} · ${pStr(p, 'skip', 'Identity')} · ${pStr(p, 'activation', 'ReLU')}`;
    case 'ViTPatchify':
      return `Patch ${pNum(p, 'patchSize', 16)}×${pNum(p, 'patchSize', 16)} · ${pStr(p, 'posEmbed', '2D RoPE')}`;
    case 'UNetStage':
      return `${pNum(p, 'depth', 3)} Levels · ${pNum(p, 'baseChannels', 64)}ch${pBool(p, 'skipConnections', true) ? ' · Skip' : ''}`;
    case 'MLPBlock':
      return `${pNum(p, 'hiddenLayers', 2)}× Linear · ${pStr(p, 'activation', 'GELU')}`;
    case 'DiTBlock':
      return `${pNum(p, 'layers', 28)}× · ${pStr(p, 'conditioning', 'AdaLN-Zero')} · ${pNum(p, 'heads', 16)}H`;
    case 'DiffusionFlow':
      return `${pNum(p, 'steps', 10)} steps · ${pStr(p, 'solver', 'Euler ODE')}`;
    case 'VAEEncDec':
      return `Latent ${pStr(p, 'latentDim', '4×32×32')}${pBool(p, 'kl', true) ? ' · KL' : ''}`;
  }
}

export function getMacroBadge(node: MacroNode): string | undefined {
  const p = resolveMacroParams(node);
  switch (node.macroType) {
    case 'TransformerBlock':
    case 'ResNetBlock':
    case 'DiTBlock': {
      const n = pNum(p, 'layers', 1);
      return n > 1 ? `${n}×` : undefined;
    }
    case 'MoELayer':
      return `Top-${pNum(p, 'topK', 2)}`;
    case 'DiffusionFlow':
      return `${pNum(p, 'steps', 10)}×`;
    default:
      return undefined;
  }
}

/**
 * Expands a macro node into concrete internal sub-nodes and sub-edges
 * used both for live expanded rendering and permanent "ungroup" operations.
 */
export function expandMacroNode(node: MacroNode): ExpandedMacroGraph {
  const def = MACRO_CATALOG[node.macroType];
  const p = resolveMacroParams(node);
  const id = node.id;
  const stage = node.stage;
  const baseRole = node.role ?? def.defaultRole;
  const badge = getMacroBadge(node);
  const title = node.label ?? def.displayName;
  const wrapperLabel = badge ? `${title} (${badge})` : title;

  const wrapper: DiagramNode = {
    id,
    kind: 'group',
    stage,
    parentId: node.parentId,
    label: wrapperLabel,
    subtitle: node.subtitle,
    role: 'surface',
    dashed: true,
    padding: 18,
    labelPosition: 'top-center',
    style: node.style,
    inspect: node.inspect,
    layout: node.layout,
  };

  const cid = (suffix: string) => `${id}__${suffix}`;
  const children: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];

  switch (node.macroType) {
    case 'TransformerBlock': {
      const norm = pStr(p, 'norm', 'Pre-RMSNorm');
      const attn = pStr(p, 'attention', 'GQA');
      const ffn = pStr(p, 'ffn', 'SwiGLU');
      const residual = pBool(p, 'residual', true);
      const isPost = norm.startsWith('Post');
      const normLabel = norm.replace(/^Pre-|^Post-/, '');

      if (!isPost) {
        children.push(
          { id: cid('norm1'), kind: 'block', parentId: id, stage, label: normLabel, role: 'norm', layout: { row: 0, col: 0, width: 168, height: 34 } },
          { id: cid('attn'), kind: 'block', parentId: id, stage, label: attn, subtitle: 'Attention', role: 'attention', layout: { row: 1, col: 0, width: 168, height: 44 } },
          { id: cid('add1'), kind: 'operator', parentId: id, stage, symbol: '+', shape: 'circle', role: 'overlay', layout: { row: 2, col: 0 } },
          { id: cid('norm2'), kind: 'block', parentId: id, stage, label: normLabel, role: 'norm', layout: { row: 3, col: 0, width: 168, height: 34 } },
          { id: cid('ffn'), kind: 'block', parentId: id, stage, label: ffn, subtitle: 'Feed-Forward', role: ffn === 'MoE' ? 'expert' : baseRole, layout: { row: 4, col: 0, width: 168, height: 44 } },
          { id: cid('add2'), kind: 'operator', parentId: id, stage, symbol: '+', shape: 'circle', role: 'overlay', layout: { row: 5, col: 0 } },
        );
        edges.push(
          { id: cid('e1'), from: cid('norm1'), to: cid('attn'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e2'), from: cid('attn'), to: cid('add1'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e3'), from: cid('add1'), to: cid('norm2'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e4'), from: cid('norm2'), to: cid('ffn'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e5'), from: cid('ffn'), to: cid('add2'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        );
        if (residual) {
          edges.push(
            { id: cid('res1'), from: cid('norm1'), to: cid('add1'), fromPort: 'right', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', detour: 26, labelPosition: 'mid', bundleCount: 1 },
            { id: cid('res2'), from: cid('norm2'), to: cid('add2'), fromPort: 'right', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', detour: 26, labelPosition: 'mid', bundleCount: 1 },
          );
        }
        return { wrapper, children, edges, entryNodeId: cid('norm1'), exitNodeId: cid('add2') };
      } else {
        children.push(
          { id: cid('attn'), kind: 'block', parentId: id, stage, label: attn, role: 'attention', layout: { row: 0, col: 0, width: 168, height: 42 } },
          { id: cid('add1'), kind: 'operator', parentId: id, stage, symbol: '+', shape: 'circle', role: 'overlay', layout: { row: 1, col: 0 } },
          { id: cid('norm1'), kind: 'block', parentId: id, stage, label: normLabel, role: 'norm', layout: { row: 2, col: 0, width: 168, height: 34 } },
          { id: cid('ffn'), kind: 'block', parentId: id, stage, label: ffn, role: baseRole, layout: { row: 3, col: 0, width: 168, height: 42 } },
          { id: cid('add2'), kind: 'operator', parentId: id, stage, symbol: '+', shape: 'circle', role: 'overlay', layout: { row: 4, col: 0 } },
          { id: cid('norm2'), kind: 'block', parentId: id, stage, label: normLabel, role: 'norm', layout: { row: 5, col: 0, width: 168, height: 34 } },
        );
        edges.push(
          { id: cid('e1'), from: cid('attn'), to: cid('add1'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e2'), from: cid('add1'), to: cid('norm1'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e3'), from: cid('norm1'), to: cid('ffn'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e4'), from: cid('ffn'), to: cid('add2'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e5'), from: cid('add2'), to: cid('norm2'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        );
        if (residual) {
          edges.push(
            { id: cid('res1'), from: cid('attn'), to: cid('add1'), fromPort: 'right', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', detour: 26, labelPosition: 'mid', bundleCount: 1 },
            { id: cid('res2'), from: cid('ffn'), to: cid('add2'), fromPort: 'right', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', detour: 26, labelPosition: 'mid', bundleCount: 1 },
          );
        }
        return { wrapper, children, edges, entryNodeId: cid('attn'), exitNodeId: cid('norm2') };
      }
    }

    case 'ResNetBlock': {
      const variant = pStr(p, 'variant', 'Bottleneck');
      const skip = pStr(p, 'skip', 'Identity');
      const act = pStr(p, 'activation', 'ReLU');
      const norm = pStr(p, 'norm', 'BatchNorm');
      const shortNorm = norm === 'BatchNorm' ? 'BN' : norm === 'GroupNorm' ? 'GN' : 'LN';

      if (variant === 'Bottleneck') {
        children.push(
          { id: cid('conv1'), kind: 'block', parentId: id, stage, label: 'Conv 1×1', subtitle: `${shortNorm} + ${act}`, role: baseRole, layout: { row: 0, col: 0, width: 152, height: 42 } },
          { id: cid('conv2'), kind: 'block', parentId: id, stage, label: 'Conv 3×3', subtitle: `${shortNorm} + ${act}`, role: baseRole, layout: { row: 1, col: 0, width: 152, height: 42 } },
          { id: cid('conv3'), kind: 'block', parentId: id, stage, label: 'Conv 1×1', subtitle: shortNorm, role: baseRole, layout: { row: 2, col: 0, width: 152, height: 42 } },
          { id: cid('add'), kind: 'operator', parentId: id, stage, symbol: '+', shape: 'circle', role: 'overlay', layout: { row: 3, col: 0 } },
          { id: cid('act_out'), kind: 'block', parentId: id, stage, label: act, role: 'norm', layout: { row: 4, col: 0, width: 112, height: 32 } },
        );
        edges.push(
          { id: cid('e1'), from: cid('conv1'), to: cid('conv2'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e2'), from: cid('conv2'), to: cid('conv3'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e3'), from: cid('conv3'), to: cid('add'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('e4'), from: cid('add'), to: cid('act_out'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        );
        if (skip === '1×1 Conv') {
          children.push({
            id: cid('skip_proj'),
            kind: 'block',
            parentId: id,
            stage,
            label: '1×1 Proj',
            subtitle: shortNorm,
            role: 'accent',
            layout: { row: 1, col: 1, width: 100, height: 40 },
          });
          edges.push(
            { id: cid('s1'), from: cid('conv1'), to: cid('skip_proj'), fromPort: 'right', toPort: 'bottom', style: 'dashed', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
            { id: cid('s2'), from: cid('skip_proj'), to: cid('add'), fromPort: 'top', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          );
        } else {
          edges.push({
            id: cid('s_id'),
            from: cid('conv1'),
            to: cid('add'),
            fromPort: 'right',
            toPort: 'right',
            style: 'dashed',
            routing: 'orthogonal',
            arrow: 'end',
            detour: 32,
            label: 'Identity',
            labelPosition: 'mid',
            bundleCount: 1,
          });
        }
        return { wrapper, children, edges, entryNodeId: cid('conv1'), exitNodeId: cid('act_out') };
      }

      children.push(
        { id: cid('conv1'), kind: 'block', parentId: id, stage, label: 'Conv 3×3', subtitle: `${shortNorm} + ${act}`, role: baseRole, layout: { row: 0, col: 0, width: 152, height: 42 } },
        { id: cid('conv2'), kind: 'block', parentId: id, stage, label: 'Conv 3×3', subtitle: shortNorm, role: baseRole, layout: { row: 1, col: 0, width: 152, height: 42 } },
        { id: cid('add'), kind: 'operator', parentId: id, stage, symbol: '+', shape: 'circle', role: 'overlay', layout: { row: 2, col: 0 } },
        { id: cid('act_out'), kind: 'block', parentId: id, stage, label: act, role: 'norm', layout: { row: 3, col: 0, width: 112, height: 32 } },
      );
      edges.push(
        { id: cid('e1'), from: cid('conv1'), to: cid('conv2'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('e2'), from: cid('conv2'), to: cid('add'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('e3'), from: cid('add'), to: cid('act_out'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('s_id'), from: cid('conv1'), to: cid('add'), fromPort: 'right', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', detour: 30, label: skip, labelPosition: 'mid', bundleCount: 1 },
      );
      return { wrapper, children, edges, entryNodeId: cid('conv1'), exitNodeId: cid('act_out') };
    }

    case 'MoELayer': {
      const experts = pNum(p, 'experts', 8);
      const topK = pNum(p, 'topK', 2);
      const shared = pNum(p, 'sharedExperts', 1);
      const routerLabel = pStr(p, 'router', 'Top-k Gate');

      children.push(
        { id: cid('router'), kind: 'block', parentId: id, stage, label: routerLabel, subtitle: `Top-${topK} of ${experts}`, role: 'attention', layout: { row: 0, col: 0, colSpan: 3, width: 170, height: 40 } },
        { id: cid('exp1'), kind: 'block', parentId: id, stage, label: 'Expert 1', role: 'expert', layout: { row: 1, col: 0, width: 88, height: 38 } },
        { id: cid('exp2'), kind: 'block', parentId: id, stage, label: 'Expert 2', role: 'expert', layout: { row: 1, col: 1, width: 88, height: 38 } },
        { id: cid('expN'), kind: 'block', parentId: id, stage, label: `Expert ${experts}`, role: 'expert', style: { dashed: true }, layout: { row: 1, col: 2, width: 92, height: 38 } },
        { id: cid('sum'), kind: 'operator', parentId: id, stage, symbol: '⊕', shape: 'circle', role: 'overlay', layout: { row: 2, col: 1 } },
      );
      edges.push(
        { id: cid('r1'), from: cid('router'), to: cid('exp1'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('r2'), from: cid('router'), to: cid('exp2'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('r3'), from: cid('router'), to: cid('expN'), fromPort: 'top', toPort: 'bottom', style: 'dashed', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('o1'), from: cid('exp1'), to: cid('sum'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('o2'), from: cid('exp2'), to: cid('sum'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('o3'), from: cid('expN'), to: cid('sum'), fromPort: 'top', toPort: 'bottom', style: 'dashed', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
      );
      if (shared > 0) {
        children.push({
          id: cid('shared'),
          kind: 'block',
          parentId: id,
          stage,
          label: shared > 1 ? `Shared (${shared}×)` : 'Shared Expert',
          role: 'backbone',
          layout: { row: 1, col: 3, width: 112, height: 38 },
        });
        edges.push(
          { id: cid('rs'), from: cid('router'), to: cid('shared'), fromPort: 'right', toPort: 'bottom', style: 'solid', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          { id: cid('os'), from: cid('shared'), to: cid('sum'), fromPort: 'top', toPort: 'right', style: 'solid', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        );
      }
      return { wrapper, children, edges, entryNodeId: cid('router'), exitNodeId: cid('sum') };
    }

    case 'VLMBackbone': {
      const tokenRows = pNum(p, 'tokenRows', 2);
      const tokenCount = pNum(p, 'tokenCount', 14);
      children.push(
        { id: cid('embed'), kind: 'block', parentId: id, stage, label: 'Multimodal Token Merge', subtitle: 'Vision + Language Embeddings', role: 'vision', layout: { row: 0, col: 0, width: 240, height: 40 } },
        { id: cid('strip'), kind: 'token_strip', parentId: id, stage, rows: tokenRows, tokenCount, overlayLabel: node.label ?? 'Transformer Backbone', overlaySubtitle: node.subtitle, role: baseRole, orientation: 'horizontal', layout: { row: 1, col: 0, width: 280, height: 74 } },
        { id: cid('head'), kind: 'block', parentId: id, stage, label: 'RMSNorm + LM Head', role: 'norm', layout: { row: 2, col: 0, width: 210, height: 36 } },
      );
      edges.push(
        { id: cid('e1'), from: cid('embed'), to: cid('strip'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('e2'), from: cid('strip'), to: cid('head'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
      );
      return { wrapper, children, edges, entryNodeId: cid('embed'), exitNodeId: cid('head') };
    }

    case 'ActionExpert': {
      const cond = pStr(p, 'conditioning', 'KV-Cache');
      const obj = pStr(p, 'objective', 'Flow Matching');
      children.push(
        { id: cid('noise_proj'), kind: 'block', parentId: id, stage, label: 'Action + Time $t$ Proj', role: 'action', layout: { row: 0, col: 0, width: 176, height: 38 } },
        { id: cid('cond_attn'), kind: 'block', parentId: id, stage, label: `${cond} Attention`, role: 'expert', layout: { row: 1, col: 0, width: 176, height: 42 } },
        { id: cid('flow_mlp'), kind: 'block', parentId: id, stage, label: 'Action FFN', subtitle: obj, role: 'expert', layout: { row: 2, col: 0, width: 176, height: 42 } },
      );
      edges.push(
        { id: cid('e1'), from: cid('noise_proj'), to: cid('cond_attn'), fromPort: 'top', toPort: 'bottom', style: 'dashed', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 2 },
        { id: cid('e2'), from: cid('cond_attn'), to: cid('flow_mlp'), fromPort: 'top', toPort: 'bottom', style: 'dashed', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 2 },
      );
      return { wrapper, children, edges, entryNodeId: cid('noise_proj'), exitNodeId: cid('flow_mlp') };
    }

    case 'ViTPatchify': {
      const patchSize = pNum(p, 'patchSize', 16);
      const grid = pStr(p, 'grid', '14×14');
      const clsToken = pBool(p, 'clsToken', true);
      const posEmbed = pStr(p, 'posEmbed', '2D RoPE');
      children.push(
        { id: cid('split'), kind: 'block', parentId: id, stage, label: `Patch Split (${patchSize}×${patchSize})`, subtitle: `Grid ${grid}`, role: 'vision', layout: { row: 0, col: 0, width: 176, height: 40 } },
        { id: cid('proj'), kind: 'trapezoid', parentId: id, stage, direction: 'up', taperRatio: 0.78, label: 'Linear Proj', role: 'vision', layout: { row: 1, col: 0, width: 150, height: 36 } },
        { id: cid('pos'), kind: 'block', parentId: id, stage, label: posEmbed, subtitle: clsToken ? '+ [CLS] Token' : 'Pos Embed', role: 'norm', layout: { row: 2, col: 0, width: 176, height: 40 } },
      );
      edges.push(
        { id: cid('e1'), from: cid('split'), to: cid('proj'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('e2'), from: cid('proj'), to: cid('pos'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
      );
      return { wrapper, children, edges, entryNodeId: cid('split'), exitNodeId: cid('pos') };
    }

    case 'UNetStage': {
      const depth = Math.min(4, Math.max(2, pNum(p, 'depth', 3)));
      const skip = pBool(p, 'skipConnections', true);
      const attn = pBool(p, 'bottleneckAttn', true);
      const baseCh = pNum(p, 'baseChannels', 64);

      for (let i = 0; i < depth; i++) {
        const ch = baseCh * Math.pow(2, i);
        children.push({
          id: cid(`enc_${i}`),
          kind: 'block',
          parentId: id,
          stage,
          label: `Enc L${i + 1}`,
          subtitle: `${ch} ch`,
          role: 'vision',
          layout: { row: depth - i, col: 0, width: 112, height: 38 },
        });
        children.push({
          id: cid(`dec_${i}`),
          kind: 'block',
          parentId: id,
          stage,
          label: `Dec L${i + 1}`,
          subtitle: `${ch} ch`,
          role: 'accent',
          layout: { row: depth - i, col: 2, width: 112, height: 38 },
        });
        if (i > 0) {
          edges.push(
            { id: cid(`down_${i}`), from: cid(`enc_${i - 1}`), to: cid(`enc_${i}`), fromPort: 'bottom', toPort: 'top', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
            { id: cid(`up_${i}`), from: cid(`dec_${i}`), to: cid(`dec_${i - 1}`), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
          );
        }
        if (skip) {
          edges.push({
            id: cid(`skip_${i}`),
            from: cid(`enc_${i}`),
            to: cid(`dec_${i}`),
            fromPort: 'right',
            toPort: 'left',
            style: 'dashed',
            routing: 'straight',
            arrow: 'end',
            label: 'skip',
            labelPosition: 'mid',
            bundleCount: 1,
          });
        }
      }
      children.push({
        id: cid('bottleneck'),
        kind: 'block',
        parentId: id,
        stage,
        label: attn ? 'Bottleneck + Attn' : 'Bottleneck',
        subtitle: `${baseCh * Math.pow(2, depth)} ch`,
        role: 'attention',
        layout: { row: 0, col: 1, width: 146, height: 42 },
      });
      edges.push(
        { id: cid('to_bot'), from: cid(`enc_${depth - 1}`), to: cid('bottleneck'), fromPort: 'bottom', toPort: 'left', style: 'solid', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('from_bot'), from: cid('bottleneck'), to: cid(`dec_${depth - 1}`), fromPort: 'right', toPort: 'bottom', style: 'solid', routing: 'orthogonal', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
      );
      return { wrapper, children, edges, entryNodeId: cid('enc_0'), exitNodeId: cid('dec_0') };
    }

    case 'MLPBlock': {
      const hidden = pNum(p, 'hiddenLayers', 2);
      const act = pStr(p, 'activation', 'GELU');
      const norm = pStr(p, 'norm', 'LayerNorm');
      const dropout = pBool(p, 'dropout', false);
      let row = 0;
      const ids: string[] = [];
      if (norm !== 'None') {
        const nid = cid('norm');
        children.push({ id: nid, kind: 'block', parentId: id, stage, label: norm, role: 'norm', layout: { row: row++, col: 0, width: 144, height: 32 } });
        ids.push(nid);
      }
      for (let i = 0; i < Math.min(4, hidden); i++) {
        const lid = cid(`fc_${i}`);
        children.push({
          id: lid,
          kind: 'block',
          parentId: id,
          stage,
          label: `Linear ${i + 1}`,
          subtitle: i < hidden - 1 ? act : undefined,
          role: baseRole,
          layout: { row: row++, col: 0, width: 144, height: 38 },
        });
        ids.push(lid);
      }
      if (dropout) {
        const did = cid('drop');
        children.push({ id: did, kind: 'block', parentId: id, stage, label: 'Dropout', role: 'neutral', layout: { row: row++, col: 0, width: 120, height: 30 } });
        ids.push(did);
      }
      for (let i = 0; i < ids.length - 1; i++) {
        edges.push({
          id: cid(`e_${i}`),
          from: ids[i],
          to: ids[i + 1],
          fromPort: 'top',
          toPort: 'bottom',
          style: 'solid',
          routing: 'straight',
          arrow: 'end',
          labelPosition: 'mid',
          bundleCount: 1,
        });
      }
      return { wrapper, children, edges, entryNodeId: ids[0], exitNodeId: ids[ids.length - 1] };
    }

    case 'DiTBlock': {
      const cond = pStr(p, 'conditioning', 'AdaLN-Zero');
      const ffn = pStr(p, 'ffn', 'MLP');
      children.push(
        { id: cid('cond'), kind: 'block', parentId: id, stage, label: cond, subtitle: '$(\\gamma, \\beta, \\alpha)$ from $(t, c)$', role: 'prompt', layout: { row: 0, col: 0, width: 184, height: 42 } },
        { id: cid('attn'), kind: 'block', parentId: id, stage, label: 'Multi-Head Self-Attn', role: 'attention', layout: { row: 1, col: 0, width: 184, height: 42 } },
        { id: cid('add1'), kind: 'operator', parentId: id, stage, symbol: '+', shape: 'circle', role: 'overlay', layout: { row: 2, col: 0 } },
        { id: cid('ffn'), kind: 'block', parentId: id, stage, label: `Pointwise ${ffn}`, role: 'backbone', layout: { row: 3, col: 0, width: 184, height: 42 } },
        { id: cid('add2'), kind: 'operator', parentId: id, stage, symbol: '+', shape: 'circle', role: 'overlay', layout: { row: 4, col: 0 } },
      );
      edges.push(
        { id: cid('e1'), from: cid('cond'), to: cid('attn'), fromPort: 'top', toPort: 'bottom', style: 'dashed', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('e2'), from: cid('attn'), to: cid('add1'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('e3'), from: cid('add1'), to: cid('ffn'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('e4'), from: cid('ffn'), to: cid('add2'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('res1'), from: cid('attn'), to: cid('add1'), fromPort: 'right', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', detour: 26, labelPosition: 'mid', bundleCount: 1 },
        { id: cid('res2'), from: cid('ffn'), to: cid('add2'), fromPort: 'right', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', detour: 26, labelPosition: 'mid', bundleCount: 1 },
      );
      return { wrapper, children, edges, entryNodeId: cid('cond'), exitNodeId: cid('add2') };
    }

    case 'DiffusionFlow': {
      const obj = pStr(p, 'objective', 'Flow Matching');
      const steps = pNum(p, 'steps', 10);
      const solver = pStr(p, 'solver', 'Euler ODE');
      children.push(
        { id: cid('noise'), kind: 'block', parentId: id, stage, label: 'Noise $z_0 \\sim \\mathcal{N}(0,I)$', role: 'neutral', layout: { row: 0, col: 0, width: 184, height: 38 } },
        { id: cid('denoiser'), kind: 'block', parentId: id, stage, label: `Denoiser $v_\\theta(z_t, t, c)$`, subtitle: obj, role: 'action', layout: { row: 1, col: 0, width: 184, height: 46 } },
        { id: cid('solver'), kind: 'block', parentId: id, stage, label: `${solver} (${steps} steps)`, role: 'expert', layout: { row: 2, col: 0, width: 184, height: 38 } },
      );
      edges.push(
        { id: cid('e1'), from: cid('noise'), to: cid('denoiser'), fromPort: 'top', toPort: 'bottom', style: 'dashed', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('e2'), from: cid('denoiser'), to: cid('solver'), fromPort: 'top', toPort: 'bottom', style: 'solid', routing: 'straight', arrow: 'end', labelPosition: 'mid', bundleCount: 1 },
        { id: cid('loop'), from: cid('solver'), to: cid('denoiser'), fromPort: 'right', toPort: 'right', style: 'dashed', routing: 'orthogonal', arrow: 'end', detour: 28, label: '$t \\to t+\\Delta t$', labelPosition: 'mid', bundleCount: 1 },
      );
      return { wrapper, children, edges, entryNodeId: cid('noise'), exitNodeId: cid('solver') };
    }

    case 'VAEEncDec': {
      const mode = pStr(p, 'mode', 'Autoencoder');
      const latentDim = pStr(p, 'latentDim', '4×32×32');
      const kl = pBool(p, 'kl', true);
      const seq: string[] = [];
      let row = 0;

      if (mode === 'Encoder' || mode === 'Autoencoder') {
        children.push({ id: cid('enc'), kind: 'trapezoid', parentId: id, stage, direction: 'up', taperRatio: 0.65, label: 'VAE Encoder', role: 'vision', layout: { row: row++, col: 0, width: 168, height: 42 } });
        seq.push(cid('enc'));
      }
      if (kl) {
        children.push({ id: cid('kl'), kind: 'block', parentId: id, stage, label: '$z = \\mu + \\sigma \\odot \\epsilon$', subtitle: `Latent ${latentDim}`, role: 'action', layout: { row: row++, col: 0, width: 176, height: 42 } });
        seq.push(cid('kl'));
      } else {
        children.push({ id: cid('latent'), kind: 'block', parentId: id, stage, label: `Latent $z$`, subtitle: latentDim, role: 'action', layout: { row: row++, col: 0, width: 152, height: 38 } });
        seq.push(cid('latent'));
      }
      if (mode === 'Decoder' || mode === 'Autoencoder') {
        children.push({ id: cid('dec'), kind: 'trapezoid', parentId: id, stage, direction: 'down', taperRatio: 0.65, label: 'VAE Decoder', role: 'accent', layout: { row: row++, col: 0, width: 168, height: 42 } });
        seq.push(cid('dec'));
      }
      for (let i = 0; i < seq.length - 1; i++) {
        edges.push({
          id: cid(`e_${i}`),
          from: seq[i],
          to: seq[i + 1],
          fromPort: 'top',
          toPort: 'bottom',
          style: 'solid',
          routing: 'straight',
          arrow: 'end',
          labelPosition: 'mid',
          bundleCount: 1,
        });
      }
      return { wrapper, children, edges, entryNodeId: seq[0], exitNodeId: seq[seq.length - 1] };
    }
  }
}

export const PRIMITIVE_CATALOG = [
  {
    kind: 'block',
    displayName: 'Module Block',
    description: 'Clean rounded rectangle with title, subtitle/params, optional N× badge and layered stack effect.',
  },
  {
    kind: 'trapezoid',
    displayName: 'Trapezoid Encoder / Projector',
    description: 'Tapered encoder/decoder block (supports count=3 for evenly spaced multi-camera vision encoders).',
  },
  {
    kind: 'token_strip',
    displayName: 'Token Sequence Strip',
    description: 'Rounded token bar with pill slots or numeric tokens, optional center white overlay banner, and optional phase split.',
  },
  {
    kind: 'pill_stack',
    displayName: 'Stacked Prompt / Output Pills',
    description: 'Aligned vertical stack of pastel pills (text or numeric tokens) with external left/right annotations.',
  },
  {
    kind: 'matrix_grid',
    displayName: 'Attention Mask / Tensor Grid',
    description: 'Causal, bidirectional, block-causal, or custom matrix/table grid.',
  },
  {
    kind: 'operator',
    displayName: 'Math Operator Node',
    description: 'Compact circle/pill node for +, ×, ⊕, Concat, Norm, Softmax.',
  },
  {
    kind: 'image',
    displayName: 'Image Thumbnail',
    description: 'Single rounded-corner local image node from assets/.',
  },
  {
    kind: 'image_strip',
    displayName: 'Image Thumbnail Strip',
    description: 'Aligned horizontal row of rounded-corner images with a shared caption underneath.',
  },
  {
    kind: 'group',
    displayName: 'Group Container',
    description: 'Solid or dashed frame enclosing child nodes.',
  },
  {
    kind: 'label',
    displayName: 'Clean Text / Math Label',
    description: 'Borderless caption or annotation supporting $LaTeX$ math.',
  },
] as const;
