import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  applyDiagramPatches,
  DiagramDocumentSchema,
  DiagramPatchListSchema,
  getComponentCatalog,
} from '@magictable/schema';
import {
  layoutDiagram,
  renderDiagramToPng,
  renderDiagramToSvg,
} from '@magictable/renderer';
import {
  listDiagramFiles,
  readDiagramFile,
  writeDiagramFile,
} from './workspace.js';

export interface McpServerOptions {
  workspaceDir: string;
  onDiagramMutated?: (absolutePath: string) => void;
}

export function createMagicTableMcpServer(opts: McpServerOptions): McpServer {
  const workspaceDir = resolve(opts.workspaceDir);
  const server = new McpServer({
    name: 'magictable',
    version: '0.1.0',
  });

  // 1. list_components
  server.tool(
    'list_components',
    'List all available MagicTable primitive node kinds, parametric ML macro components (TransformerBlock, ResNetBlock, VLMBackbone, ActionExpert, MoELayer, UNetStage, DiTBlock, DiffusionFlow, VAEEncDec, ViTPatchify, MLPBlock) with their parameter schemas, and curated academic paper themes.',
    {},
    async () => {
      const catalog = getComponentCatalog();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(catalog, null, 2),
          },
        ],
      };
    },
  );

  // 2. list_diagrams
  server.tool(
    'list_diagrams',
    'List *.mt.json model architecture diagrams in the workspace or a specified directory.',
    {
      dir: z
        .string()
        .optional()
        .describe('Optional directory to scan (defaults to the active workspace).'),
    },
    async ({ dir }) => {
      const target = dir
        ? isAbsolute(dir)
          ? dir
          : resolve(workspaceDir, dir)
        : workspaceDir;
      const files = listDiagramFiles(target);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ directory: target, count: files.length, files }, null, 2),
          },
        ],
      };
    },
  );

  // 3. get_diagram
  server.tool(
    'get_diagram',
    'Read an existing *.mt.json diagram file, returning its full semantic JSON spec (including user manual layout overrides and inspect metadata) plus current layout bounds and diagnostics.',
    {
      path: z
        .string()
        .describe('Path to the *.mt.json file (absolute or relative to workspace).'),
    },
    async ({ path }) => {
      const { displayPath, absolutePath, document } = readDiagramFile(workspaceDir, path);
      const layout = layoutDiagram(document);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                path: displayPath,
                absolutePath,
                document,
                layoutSummary: {
                  width: layout.width,
                  height: layout.height,
                  diagnostics: layout.diagnostics,
                },
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // 4. create_diagram
  server.tool(
    'create_diagram',
    'Create (or overwrite) a *.mt.json model architecture diagram from a clean semantic spec. Automatically runs hybrid grid layout and returns overlap/clipping diagnostics. Follow up with render_preview to visually inspect the result.',
    {
      path: z
        .string()
        .describe('Target file path (e.g. "my-model.mt.json" or absolute path).'),
      document: DiagramDocumentSchema.describe(
        'Complete MagicTable v1.0 diagram specification (meta, stages, nodes, edges).',
      ),
    },
    async ({ path, document }) => {
      const saved = writeDiagramFile(workspaceDir, path, document);
      const layout = layoutDiagram(saved.document);
      opts.onDiagramMutated?.(saved.absolutePath);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                path: saved.displayPath,
                absolutePath: saved.absolutePath,
                width: layout.width,
                height: layout.height,
                nodeCount: saved.document.nodes.length,
                edgeCount: saved.document.edges.length,
                diagnostics: layout.diagnostics,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // 5. patch_diagram
  server.tool(
    'patch_diagram',
    'Apply surgical incremental patch operations (upsertNode, updateNode, deleteNode, upsertEdge, updateEdge, deleteEdge, upsertStage, deleteStage, updateMeta, toggleExpand, ungroupMacro, clearLayoutOverrides) to an existing *.mt.json diagram while preserving user manual layout overrides.',
    {
      path: z.string().describe('Path to the existing *.mt.json diagram.'),
      operations: DiagramPatchListSchema.describe(
        'Ordered list of typed patch operations to apply.',
      ),
    },
    async ({ path, operations }) => {
      const existing = readDiagramFile(workspaceDir, path);
      const updated = applyDiagramPatches(existing.document, operations);
      const saved = writeDiagramFile(workspaceDir, existing.absolutePath, updated);
      const layout = layoutDiagram(saved.document);
      opts.onDiagramMutated?.(saved.absolutePath);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                path: saved.displayPath,
                absolutePath: saved.absolutePath,
                appliedOps: operations.length,
                width: layout.width,
                height: layout.height,
                diagnostics: layout.diagnostics,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // 6. toggle_expand
  server.tool(
    'toggle_expand',
    'Expand or collapse a parametric macro component (e.g. TransformerBlock, ResNetBlock, MoELayer, UNetStage, DiTBlock) in an existing diagram.',
    {
      path: z.string().describe('Path to the *.mt.json diagram.'),
      nodeId: z.string().describe('ID of the macro node to expand or collapse.'),
      collapsed: z
        .boolean()
        .optional()
        .describe('Explicit target state (true=collapsed, false=expanded). Omit to toggle.'),
    },
    async ({ path, nodeId, collapsed }) => {
      const existing = readDiagramFile(workspaceDir, path);
      const updated = applyDiagramPatches(existing.document, [
        { op: 'toggleExpand', id: nodeId, collapsed },
      ]);
      const saved = writeDiagramFile(workspaceDir, existing.absolutePath, updated);
      const layout = layoutDiagram(saved.document);
      const targetNode = saved.document.nodes.find((n) => n.id === nodeId);
      opts.onDiagramMutated?.(saved.absolutePath);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                path: saved.displayPath,
                nodeId,
                collapsed: targetNode?.kind === 'macro' ? targetNode.collapsed : null,
                width: layout.width,
                height: layout.height,
                diagnostics: layout.diagnostics,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // 7. auto_layout
  server.tool(
    'auto_layout',
    'Clear pinned manual coordinates / edge waypoints (for all nodes or specific nodeIds) and recompute a clean grid-aligned automatic layout.',
    {
      path: z.string().describe('Path to the *.mt.json diagram.'),
      nodeIds: z
        .array(z.string())
        .optional()
        .describe('Optional subset of node IDs to re-layout; omit to tidy the whole diagram.'),
    },
    async ({ path, nodeIds }) => {
      const existing = readDiagramFile(workspaceDir, path);
      const updated = applyDiagramPatches(existing.document, [
        { op: 'clearLayoutOverrides', nodeIds },
      ]);
      const saved = writeDiagramFile(workspaceDir, existing.absolutePath, updated);
      const layout = layoutDiagram(saved.document);
      opts.onDiagramMutated?.(saved.absolutePath);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                path: saved.displayPath,
                width: layout.width,
                height: layout.height,
                diagnostics: layout.diagnostics,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // 8. render_preview (Visual self-check loop!)
  server.tool(
    'render_preview',
    'Headlessly render a *.mt.json diagram to PNG and return BOTH the rendered image (so you can visually inspect alignment, spacing, labels, and aesthetics) AND machine-readable layout diagnostics (overlaps, label clips, bounding boxes). Always call this after creating or modifying a diagram.',
    {
      path: z.string().describe('Path to the *.mt.json diagram.'),
      scale: z
        .number()
        .min(1)
        .max(3)
        .default(1.5)
        .describe('Render zoom scale (1.5 is crisp and compact for visual inspection).'),
    },
    async ({ path, scale }) => {
      const { displayPath, baseDir, document } = readDiagramFile(workspaceDir, path);
      const rendered = renderDiagramToPng(document, {
        baseDir,
        scale,
        showMacroIndicators: false,
      });

      const nodeRects: Record<string, { x: number; y: number; width: number; height: number }> = {};
      for (const n of rendered.layout.nodes) {
        nodeRects[n.id] = n.rect;
      }

      return {
        content: [
          {
            type: 'image',
            data: rendered.png.toString('base64'),
            mimeType: 'image/png',
          },
          {
            type: 'text',
            text: JSON.stringify(
              {
                path: displayPath,
                width: rendered.width,
                height: rendered.height,
                pixelWidth: rendered.pixelWidth,
                pixelHeight: rendered.pixelHeight,
                diagnostics: rendered.layout.diagnostics,
                nodeRects,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // 9. export_diagram
  server.tool(
    'export_diagram',
    'Export a *.mt.json diagram to a tight-cropped vector .svg or high-DPI .png file on disk.',
    {
      path: z.string().describe('Path to the source *.mt.json diagram.'),
      outPath: z.string().describe('Destination file path (.svg or .png).'),
      format: z.enum(['svg', 'png']).default('svg'),
      scale: z.number().min(1).max(4).default(2),
      transparent: z.boolean().default(false),
    },
    async ({ path, outPath, format, scale, transparent }) => {
      const { baseDir, document } = readDiagramFile(workspaceDir, path);
      const target = isAbsolute(outPath) ? outPath : resolve(workspaceDir, outPath);
      mkdirSync(dirname(target), { recursive: true });

      const bg = transparent ? 'transparent' : undefined;
      if (format === 'svg') {
        const res = renderDiagramToSvg(document, { baseDir, background: bg });
        writeFileSync(target, res.svg, 'utf8');
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  ok: true,
                  format: 'svg',
                  outPath: target,
                  width: res.width,
                  height: res.height,
                  diagnostics: res.layout.diagnostics,
                },
                null,
                2,
              ),
            },
          ],
        };
      }

      const res = renderDiagramToPng(document, { baseDir, scale, background: bg });
      writeFileSync(target, res.png);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                format: 'png',
                outPath: target,
                width: res.width,
                height: res.height,
                pixelWidth: res.pixelWidth,
                pixelHeight: res.pixelHeight,
                diagnostics: res.layout.diagnostics,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // Register guided MCP Prompt for model architecture extraction
  server.prompt(
    'draw_model_architecture',
    'Guide an AI agent to inspect a model codebase or paper description and generate a clean, verified MagicTable *.mt.json diagram.',
    {
      targetPath: z
        .string()
        .describe('Output *.mt.json file path to create or update.'),
      modelSummary: z
        .string()
        .describe('Brief description of the model or source files to visualize.'),
    },
    async ({ targetPath, modelSummary }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Draw a clean, academic paper-style model architecture diagram at "${targetPath}" for: ${modelSummary}.`,
              '',
              'Follow this workflow:',
              '1. Call `list_components` first to inspect all built-in primitives, parametric macros (TransformerBlock, VLMBackbone, ActionExpert, MoELayer, ResNetBlock, ViTPatchify, UNetStage, DiTBlock, DiffusionFlow, VAEEncDec, MLPBlock), and theme semantic roles.',
              '2. Prefer semantic stages (e.g., pre-training vs inference, or encoder vs decoder), parametric macros for standard architectures, and relative `anchorTo` / `row`/`col` layout instead of guessing raw pixel coordinates.',
              '3. Populate `inspect` metadata (`tensorShape`, `paramsSummary`, `sourceRef`, `hyperparameters`, `notes`) on key modules so the user can click any block to study details.',
              '4. Call `create_diagram` (or `patch_diagram` if updating), then ALWAYS call `render_preview` to visually inspect the PNG and diagnostics.',
              '5. Fix any overlaps, label clipping, or crooked routing via `patch_diagram` until `diagnostics` is clean and the image looks balanced and readable.',
            ].join('\n'),
          },
        },
      ],
    }),
  );

  return server;
}

export async function startMcpStdioServer(workspaceDir: string): Promise<void> {
  const server = createMagicTableMcpServer({ workspaceDir });
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
