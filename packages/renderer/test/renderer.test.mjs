import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { applyDiagramPatches, parseDiagramDocument } from '@magictable/schema';
import {
  layoutDiagram,
  renderDiagramToPng,
  renderDiagramToSvg,
} from '../dist/index.js';

const examplesDir = resolve(import.meta.dirname, '../../../examples');

test('renders all 4 example diagrams with zero layout diagnostics and valid PNG/SVG', () => {
  for (const name of ['pi05-vla', 'transformer-moe', 'resnet-unet', 'dit-flow']) {
    const raw = JSON.parse(readFileSync(resolve(examplesDir, `${name}.mt.json`), 'utf8'));
    const doc = parseDiagramDocument(raw);
    const pngRes = renderDiagramToPng(doc, {
      baseDir: examplesDir,
      scale: 1.5,
      interactive: true,
      showMacroIndicators: true,
    });

    assert.deepEqual(
      pngRes.layout.diagnostics,
      [],
      `Expected zero diagnostics for ${name}, got: ${JSON.stringify(pngRes.layout.diagnostics)}`,
    );
    assert.ok(pngRes.svg.startsWith('<svg '));
    assert.ok(pngRes.svg.includes('data-mt-node-id='));
    // PNG magic signature
    assert.equal(pngRes.png[0], 0x89);
    assert.equal(pngRes.png[1], 0x50);
    assert.equal(pngRes.png[2], 0x4e);
    assert.equal(pngRes.png[3], 0x47);
    assert.ok(pngRes.pixelWidth > 400 && pngRes.pixelHeight > 200);
  }
});

test('embeds local SVG assets and pure-SVG MathJax formulas', () => {
  const piDoc = parseDiagramDocument(
    JSON.parse(readFileSync(resolve(examplesDir, 'pi05-vla.mt.json'), 'utf8')),
  );
  const piSvg = renderDiagramToSvg(piDoc, { baseDir: examplesDir }).svg;
  assert.ok(piSvg.includes('data:image/svg+xml;base64,'), 'Local assets should be embedded as base64 data URIs');

  const ditDoc = parseDiagramDocument(
    JSON.parse(readFileSync(resolve(examplesDir, 'dit-flow.mt.json'), 'utf8')),
  );
  const ditSvg = renderDiagramToSvg(ditDoc, { baseDir: examplesDir }).svg;
  assert.ok(!ditSvg.includes('$z_0'), 'LaTeX delimiters should be converted to SVG paths');
  assert.ok(ditSvg.includes('<path d='), 'MathJax paths should be present');
});

test('collapsing and expanding a macro cleanly adjusts diagram layout height', () => {
  const raw = JSON.parse(readFileSync(resolve(examplesDir, 'transformer-moe.mt.json'), 'utf8'));
  const expandedDoc = parseDiagramDocument(raw);
  const expandedLayout = layoutDiagram(expandedDoc);

  const collapsedDoc = applyDiagramPatches(expandedDoc, [
    { op: 'toggleExpand', id: 'transformer_main', collapsed: true },
  ]);
  const collapsedLayout = layoutDiagram(collapsedDoc);

  assert.ok(
    expandedLayout.height > collapsedLayout.height + 100,
    `Expanded height (${expandedLayout.height}) should be significantly larger than collapsed (${collapsedLayout.height})`,
  );
});

test('detects unintended sibling overlaps in diagnostics', () => {
  const overlapping = parseDiagramDocument({
    version: '1.0',
    nodes: [
      { id: 'a', kind: 'block', label: 'A', layout: { x: 100, y: 100, width: 140, height: 48, pinned: true } },
      { id: 'b', kind: 'block', label: 'B', layout: { x: 130, y: 110, width: 140, height: 48, pinned: true } },
    ],
    edges: [],
  });

  const layout = layoutDiagram(overlapping);
  assert.ok(
    layout.diagnostics.some((d) => d.code === 'OVERLAP'),
    'Should emit OVERLAP diagnostic for colliding pinned blocks',
  );
});

test('manual dx/dy nudge moves node and propagates cleanly to anchored children', () => {
  const base = parseDiagramDocument({
    version: '1.0',
    nodes: [
      { id: 'main', kind: 'block', label: 'Backbone', layout: { row: 0, col: 0 } },
      {
        id: 'cap',
        kind: 'label',
        label: 'Caption',
        layout: { anchorTo: { nodeId: 'main', position: 'below', gap: 16 } },
      },
    ],
    edges: [],
  });
  const baseLayout = layoutDiagram(base);
  const nudged = parseDiagramDocument({
    ...base,
    nodes: base.nodes.map((n) =>
      n.id === 'main' ? { ...n, layout: { ...(n.layout ?? {}), dx: 40, dy: 24 } } : n,
    ),
  });
  const nudgedLayout = layoutDiagram(nudged);

  const bMain = baseLayout.nodeMap.get('main').rect;
  const bCap = baseLayout.nodeMap.get('cap').rect;
  const nMain = nudgedLayout.nodeMap.get('main').rect;
  const nCap = nudgedLayout.nodeMap.get('cap').rect;

  // Relative spacing between parent and anchored child stays invariant
  assert.equal(nCap.x - nMain.x, bCap.x - bMain.x);
  assert.equal(nCap.y - nMain.y, bCap.y - bMain.y);
});
