import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  applyDiagramPatches,
  expandMacroNode,
  getComponentCatalog,
  MACRO_CATALOG,
  parseDiagramDocument,
} from '../dist/index.js';

const examplesDir = resolve(import.meta.dirname, '../../../examples');

test('parses all curated example *.mt.json files', () => {
  for (const name of ['pi05-vla', 'transformer-moe', 'resnet-unet', 'dit-flow']) {
    const raw = JSON.parse(readFileSync(resolve(examplesDir, `${name}.mt.json`), 'utf8'));
    const doc = parseDiagramDocument(raw);
    assert.equal(doc.version, '1.0');
    assert.ok(doc.nodes.length > 0, `${name} should have nodes`);
  }
});

test('expands all 11 parametric macros deterministically', () => {
  const catalog = getComponentCatalog();
  assert.equal(catalog.macros.length, 11);
  assert.equal(catalog.themes.length, 4);

  for (const def of Object.values(MACRO_CATALOG)) {
    const macroNode = {
      id: `m_${def.macroType}`,
      kind: 'macro',
      macroType: def.macroType,
      collapsed: false,
      params: def.defaultParams,
    };
    const expanded = expandMacroNode(macroNode);
    assert.equal(expanded.wrapper.id, macroNode.id);
    assert.equal(expanded.wrapper.kind, 'group');
    assert.ok(expanded.children.length >= 2, `${def.macroType} should expand into >=2 children`);
    assert.ok(expanded.edges.length >= 1, `${def.macroType} should have internal edges`);
    assert.ok(expanded.children.some((c) => c.id === expanded.entryNodeId));
    assert.ok(expanded.children.some((c) => c.id === expanded.exitNodeId));
  }
});

test('applyDiagramPatches preserves pinned layout overrides and supports toggleExpand & ungroupMacro', () => {
  const base = parseDiagramDocument({
    version: '1.0',
    meta: { title: 'Test Model' },
    nodes: [
      {
        id: 'in',
        kind: 'block',
        label: 'Input',
        layout: { x: 100, y: 200, pinned: true },
      },
      {
        id: 'tx',
        kind: 'macro',
        macroType: 'TransformerBlock',
        collapsed: true,
        params: { layers: 6, attention: 'GQA' },
      },
    ],
    edges: [{ id: 'e1', from: 'in', to: 'tx' }],
  });

  // Upsert without pinned should preserve manual x/y
  const afterUpsert = applyDiagramPatches(base, [
    {
      op: 'upsertNode',
      node: { id: 'in', kind: 'block', label: 'Renamed Input' },
      preserveLayoutOverride: true,
    },
    {
      op: 'toggleExpand',
      id: 'tx',
      collapsed: false,
    },
  ]);

  const inNode = afterUpsert.nodes.find((n) => n.id === 'in');
  assert.equal(inNode?.label, 'Renamed Input');
  assert.equal(inNode?.layout?.pinned, true);
  assert.equal(inNode?.layout?.x, 100);
  assert.equal(inNode?.layout?.y, 200);

  const txNode = afterUpsert.nodes.find((n) => n.id === 'tx');
  assert.equal(txNode?.kind, 'macro');
  assert.equal(txNode?.collapsed, false);

  // Ungroup macro materializes children and re-wires incoming edge
  const afterUngroup = applyDiagramPatches(afterUpsert, [
    { op: 'ungroupMacro', id: 'tx' },
  ]);
  const wrapper = afterUngroup.nodes.find((n) => n.id === 'tx');
  assert.equal(wrapper?.kind, 'group');
  assert.ok(afterUngroup.nodes.length > 5);
  const rewired = afterUngroup.edges.find((e) => e.id === 'e1');
  assert.ok(rewired?.to.startsWith('tx__'));

  // Clear overrides removes pinned coordinates
  const afterClear = applyDiagramPatches(afterUpsert, [
    { op: 'clearLayoutOverrides' },
  ]);
  const clearedIn = afterClear.nodes.find((n) => n.id === 'in');
  assert.equal(clearedIn?.layout?.pinned, undefined);
  assert.equal(clearedIn?.layout?.x, undefined);
});
