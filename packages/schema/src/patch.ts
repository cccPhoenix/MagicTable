import { z } from 'zod';
import { expandMacroNode } from './macros.js';
import {
  DiagramDocumentSchema,
  DiagramEdgeSchema,
  DiagramMetaSchema,
  DiagramNodeSchema,
  StageSchema,
  type DiagramDocument,
  type DiagramEdge,
  type DiagramNode,
  type MacroNode,
} from './types.js';

export const PatchOperationSchema = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('updateMeta'),
    meta: DiagramMetaSchema.partial(),
  }),
  z.object({
    op: z.literal('upsertStage'),
    stage: StageSchema,
  }),
  z.object({
    op: z.literal('deleteStage'),
    stageId: z.string().min(1),
  }),
  z.object({
    op: z.literal('upsertNode'),
    node: DiagramNodeSchema,
    preserveLayoutOverride: z.boolean().default(true),
  }),
  z.object({
    op: z.literal('updateNode'),
    id: z.string().min(1),
    patch: z.record(z.unknown()),
  }),
  z.object({
    op: z.literal('deleteNode'),
    id: z.string().min(1),
    deleteConnectedEdges: z.boolean().default(true),
  }),
  z.object({
    op: z.literal('upsertEdge'),
    edge: DiagramEdgeSchema,
  }),
  z.object({
    op: z.literal('updateEdge'),
    id: z.string().min(1),
    patch: DiagramEdgeSchema.partial(),
  }),
  z.object({
    op: z.literal('deleteEdge'),
    id: z.string().min(1),
  }),
  z.object({
    op: z.literal('toggleExpand'),
    id: z.string().min(1),
    collapsed: z.boolean().optional(),
  }),
  z.object({
    op: z.literal('ungroupMacro'),
    id: z.string().min(1),
  }),
  z.object({
    op: z.literal('clearLayoutOverrides'),
    nodeIds: z.array(z.string()).optional(),
  }),
]);

export type PatchOperation = z.infer<typeof PatchOperationSchema>;

export const DiagramPatchListSchema = z.array(PatchOperationSchema).min(1);

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

/**
 * Applies a sequence of typed surgical patch operations to a DiagramDocument,
 * preserving manual layout overrides by default and validating the final result.
 */
export function applyDiagramPatches(
  doc: DiagramDocument,
  operations: PatchOperation[],
): DiagramDocument {
  const next = deepClone(doc);

  for (const op of operations) {
    switch (op.op) {
      case 'updateMeta': {
        next.meta = { ...next.meta, ...op.meta };
        break;
      }

      case 'upsertStage': {
        const idx = next.stages.findIndex((s) => s.id === op.stage.id);
        if (idx >= 0) {
          next.stages[idx] = { ...next.stages[idx], ...op.stage };
        } else {
          next.stages.push(op.stage);
        }
        next.stages.sort((a, b) => a.order - b.order);
        break;
      }

      case 'deleteStage': {
        next.stages = next.stages.filter((s) => s.id !== op.stageId);
        break;
      }

      case 'upsertNode': {
        const idx = next.nodes.findIndex((n) => n.id === op.node.id);
        if (idx >= 0) {
          const existing = next.nodes[idx];
          const merged = deepClone(op.node);
          if (
            op.preserveLayoutOverride &&
            existing.layout?.pinned &&
            !merged.layout?.pinned
          ) {
            merged.layout = {
              ...(merged.layout ?? {}),
              x: existing.layout.x,
              y: existing.layout.y,
              width: merged.layout?.width ?? existing.layout.width,
              height: merged.layout?.height ?? existing.layout.height,
              pinned: true,
            };
          }
          if (
            op.preserveLayoutOverride &&
            (existing.layout?.dx !== undefined || existing.layout?.dy !== undefined) &&
            merged.layout?.dx === undefined &&
            merged.layout?.dy === undefined
          ) {
            merged.layout = {
              ...(merged.layout ?? {}),
              dx: existing.layout?.dx,
              dy: existing.layout?.dy,
            };
          }
          next.nodes[idx] = merged;
        } else {
          next.nodes.push(deepClone(op.node));
        }
        break;
      }

      case 'updateNode': {
        const idx = next.nodes.findIndex((n) => n.id === op.id);
        if (idx < 0) {
          throw new Error(`Node not found for updateNode: "${op.id}"`);
        }
        const existing = next.nodes[idx];
        const p = op.patch as Record<string, unknown>;
        const updated = {
          ...existing,
          ...p,
          style:
            p.style && typeof p.style === 'object'
              ? { ...(existing.style ?? {}), ...(p.style as Record<string, unknown>) }
              : existing.style,
          inspect:
            p.inspect && typeof p.inspect === 'object'
              ? { ...(existing.inspect ?? {}), ...(p.inspect as Record<string, unknown>) }
              : existing.inspect,
          layout:
            p.layout && typeof p.layout === 'object'
              ? { ...(existing.layout ?? {}), ...(p.layout as Record<string, unknown>) }
              : existing.layout,
          ...(existing.kind === 'macro' && p.params && typeof p.params === 'object'
            ? { params: { ...existing.params, ...(p.params as Record<string, unknown>) } }
            : {}),
        };
        next.nodes[idx] = DiagramNodeSchema.parse(updated);
        break;
      }

      case 'deleteNode': {
        next.nodes = next.nodes.filter((n) => n.id !== op.id && n.parentId !== op.id);
        if (op.deleteConnectedEdges) {
          next.edges = next.edges.filter((e) => e.from !== op.id && e.to !== op.id);
        }
        break;
      }

      case 'upsertEdge': {
        const idx = next.edges.findIndex((e) => e.id === op.edge.id);
        if (idx >= 0) {
          next.edges[idx] = deepClone(op.edge);
        } else {
          next.edges.push(deepClone(op.edge));
        }
        break;
      }

      case 'updateEdge': {
        const idx = next.edges.findIndex((e) => e.id === op.id);
        if (idx < 0) {
          throw new Error(`Edge not found for updateEdge: "${op.id}"`);
        }
        next.edges[idx] = DiagramEdgeSchema.parse({
          ...next.edges[idx],
          ...op.patch,
        });
        break;
      }

      case 'deleteEdge': {
        next.edges = next.edges.filter((e) => e.id !== op.id);
        break;
      }

      case 'toggleExpand': {
        const idx = next.nodes.findIndex((n) => n.id === op.id);
        if (idx < 0) {
          throw new Error(`Node not found for toggleExpand: "${op.id}"`);
        }
        const target = next.nodes[idx];
        if (target.kind !== 'macro') {
          throw new Error(`Node "${op.id}" is kind "${target.kind}", not a macro`);
        }
        const collapsed =
          typeof op.collapsed === 'boolean' ? op.collapsed : !target.collapsed;
        next.nodes[idx] = { ...target, collapsed };
        break;
      }

      case 'ungroupMacro': {
        const idx = next.nodes.findIndex((n) => n.id === op.id);
        if (idx < 0) {
          throw new Error(`Node not found for ungroupMacro: "${op.id}"`);
        }
        const target = next.nodes[idx];
        if (target.kind !== 'macro') {
          throw new Error(`Node "${op.id}" is not a macro`);
        }
        const expanded = expandMacroNode(target as MacroNode);
        next.nodes.splice(idx, 1, expanded.wrapper, ...expanded.children);
        next.edges.push(...expanded.edges);
        // Re-wire external edges targeting the macro to its entry/exit nodes
        next.edges = next.edges.map((e): DiagramEdge => {
          if (e.from === op.id) return { ...e, from: expanded.exitNodeId };
          if (e.to === op.id) return { ...e, to: expanded.entryNodeId };
          return e;
        });
        break;
      }

      case 'clearLayoutOverrides': {
        const targetSet = op.nodeIds ? new Set(op.nodeIds) : null;
        next.nodes = next.nodes.map((n): DiagramNode => {
          if (targetSet && !targetSet.has(n.id)) return n;
          if (!n.layout) return n;
          const { x: _x, y: _y, pinned: _p, dx: _dx, dy: _dy, ...rest } = n.layout;
          return {
            ...n,
            layout: Object.keys(rest).length > 0 ? rest : undefined,
          };
        });
        next.edges = next.edges.map((e) => {
          if (!e.waypoints) return e;
          const { waypoints: _w, ...rest } = e;
          return rest;
        });
        break;
      }
    }
  }

  return DiagramDocumentSchema.parse(next);
}
