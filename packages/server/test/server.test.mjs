import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import {
  createMagicTableMcpServer,
  startLocalServer,
} from '../dist/index.js';

test('MCP server supports full create -> patch -> toggle_expand -> render_preview -> export loop', async () => {
  const workDir = mkdtempSync(join(tmpdir(), 'magictable-mcp-'));
  try {
    const mcpServer = createMagicTableMcpServer({ workspaceDir: workDir });
    const client = new Client({ name: 'test-client', version: '0.1.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([
      mcpServer.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    // 1. list_components
    const compRes = await client.callTool({ name: 'list_components', arguments: {} });
    const catalog = JSON.parse(compRes.content[0].text);
    assert.equal(catalog.macros.length, 11);
    assert.equal(catalog.themes.length, 4);

    // 2. create_diagram
    const createRes = await client.callTool({
      name: 'create_diagram',
      arguments: {
        path: 'demo.mt.json',
        document: {
          version: '1.0',
          meta: { title: 'MCP Demo ResNet', theme: 'academic-pastel', direction: 'BT' },
          stages: [{ id: 'main', title: 'Vision Backbone', order: 0 }],
          nodes: [
            { id: 'img', kind: 'block', stage: 'main', label: 'Input Image', role: 'prompt', layout: { row: 0, col: 0 } },
            {
              id: 'res',
              kind: 'macro',
              macroType: 'ResNetBlock',
              stage: 'main',
              label: 'ResNet Stage',
              collapsed: true,
              params: { variant: 'Bottleneck', layers: 3, skip: 'Identity' },
              inspect: { tensorShape: '[B, 256, 56, 56]', sourceRef: 'model.py:L20' },
              layout: { row: 1, col: 0 },
            },
          ],
          edges: [{ id: 'e1', from: 'img', to: 'res' }],
        },
      },
    });
    const created = JSON.parse(createRes.content[0].text);
    assert.equal(created.ok, true);
    assert.deepEqual(created.diagnostics, []);

    // 3. toggle_expand
    const toggleRes = await client.callTool({
      name: 'toggle_expand',
      arguments: { path: 'demo.mt.json', nodeId: 'res', collapsed: false },
    });
    const toggled = JSON.parse(toggleRes.content[0].text);
    assert.equal(toggled.collapsed, false);

    // 4. patch_diagram
    const patchRes = await client.callTool({
      name: 'patch_diagram',
      arguments: {
        path: 'demo.mt.json',
        operations: [
          {
            op: 'upsertNode',
            node: { id: 'head', kind: 'block', stage: 'main', label: 'Linear Head', role: 'action', layout: { row: 2, col: 0 } },
          },
          {
            op: 'upsertEdge',
            edge: { id: 'e2', from: 'res', to: 'head' },
          },
        ],
      },
    });
    const patched = JSON.parse(patchRes.content[0].text);
    assert.equal(patched.appliedOps, 2);

    // 5. render_preview returns BOTH PNG image block and diagnostic JSON text block
    const previewRes = await client.callTool({
      name: 'render_preview',
      arguments: { path: 'demo.mt.json', scale: 1.5 },
    });
    assert.equal(previewRes.content.length, 2);
    assert.equal(previewRes.content[0].type, 'image');
    assert.equal(previewRes.content[0].mimeType, 'image/png');
    const pngBytes = Buffer.from(previewRes.content[0].data, 'base64');
    assert.equal(pngBytes[0], 0x89);
    const diagInfo = JSON.parse(previewRes.content[1].text);
    assert.deepEqual(diagInfo.diagnostics, []);

    // 6. export_diagram to SVG and PNG
    const svgExport = await client.callTool({
      name: 'export_diagram',
      arguments: { path: 'demo.mt.json', outPath: 'out/demo.svg', format: 'svg' },
    });
    assert.equal(JSON.parse(svgExport.content[0].text).ok, true);
    assert.ok(existsSync(join(workDir, 'out/demo.svg')));

    const pngExport = await client.callTool({
      name: 'export_diagram',
      arguments: { path: 'demo.mt.json', outPath: 'out/demo.png', format: 'png', scale: 2 },
    });
    assert.equal(JSON.parse(pngExport.content[0].text).ok, true);
    assert.ok(existsSync(join(workDir, 'out/demo.png')));

    await client.close();
    await mcpServer.close();
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
});

test('HTTP REST API, asset upload, export endpoints, and WebSocket live file watcher work end-to-end', async () => {
  const workDir = mkdtempSync(join(tmpdir(), 'magictable-http-'));
  const running = await startLocalServer({ workspaceDir: workDir, port: 0 });
  try {
    // Health & catalog
    const health = await (await fetch(`${running.url}/api/health`)).json();
    assert.equal(health.ok, true);

    const catalog = await (await fetch(`${running.url}/api/catalog`)).json();
    assert.equal(catalog.macros.length, 11);

    // Connect WebSocket listener
    const wsMessages = [];
    const ws = new WebSocket(`ws://${running.host}:${running.port}/ws`);
    await new Promise((resolveOpen) => ws.once('open', resolveOpen));
    ws.on('message', (data) => wsMessages.push(JSON.parse(data.toString())));

    // Create a diagram via POST
    const postRes = await fetch(`${running.url}/api/diagrams/file?path=net.mt.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        document: {
          version: '1.0',
          meta: { title: 'REST Test' },
          nodes: [{ id: 'a', kind: 'block', label: 'Encoder' }],
          edges: [],
        },
      }),
    });
    assert.equal(postRes.status, 201);
    const created = await postRes.json();
    assert.ok(created.svg.includes('<svg'));

    // Patch diagram via PATCH
    const patchRes = await fetch(`${running.url}/api/diagrams/file?path=net.mt.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        operations: [{ op: 'updateNode', id: 'a', patch: { label: 'Vision Encoder' } }],
      }),
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.document.nodes[0].label, 'Vision Encoder');

    // Upload asset
    const assetRes = await fetch(
      `${running.url}/api/assets?diagramPath=net.mt.json&filename=sample.svg`,
      {
        method: 'POST',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>',
      },
    );
    assert.equal(assetRes.status, 201);
    const asset = await assetRes.json();
    assert.equal(asset.relativeSrc, 'assets/sample.svg');
    assert.ok(existsSync(asset.absolutePath));

    // Export SVG & PNG
    const svgOut = await fetch(`${running.url}/api/diagrams/export?path=net.mt.json&format=svg`);
    assert.equal(svgOut.status, 200);
    assert.ok((await svgOut.text()).includes('Vision Encoder'));

    const pngOut = await fetch(`${running.url}/api/diagrams/export?path=net.mt.json&format=png`);
    assert.equal(pngOut.status, 200);
    const pngBuf = Buffer.from(await pngOut.arrayBuffer());
    assert.equal(pngBuf[0], 0x89);

    // External disk edit triggers WebSocket broadcast
    writeFileSync(
      join(workDir, 'net.mt.json'),
      JSON.stringify({
        version: '1.0',
        meta: { title: 'Edited From External Agent' },
        nodes: [{ id: 'a', kind: 'block', label: 'External Edit' }],
        edges: [],
      }),
    );
    await new Promise((r) => setTimeout(r, 150));
    assert.ok(
      wsMessages.some((m) => m.type === 'diagram:changed' && m.path === 'net.mt.json'),
      `Expected diagram:changed WS event, received: ${JSON.stringify(wsMessages)}`,
    );

    ws.close();
  } finally {
    await running.close();
    rmSync(workDir, { recursive: true, force: true });
  }
});
