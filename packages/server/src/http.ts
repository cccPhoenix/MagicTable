import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import chokidar from 'chokidar';
import { WebSocketServer, type WebSocket } from 'ws';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  applyDiagramPatches,
  DiagramDocumentSchema,
  DiagramPatchListSchema,
  getComponentCatalog,
} from '@magictable/schema';
import {
  renderDiagramToPng,
  renderDiagramToSvg,
} from '@magictable/renderer';
import { createMagicTableMcpServer } from './mcp.js';
import {
  listDiagramFiles,
  readDiagramFile,
  saveDiagramAsset,
  toDisplayPath,
  writeDiagramFile,
} from './workspace.js';

export interface LocalServerOptions {
  workspaceDir: string;
  port?: number;
  host?: string;
  /** When true, fail immediately if `port` is already in use instead of trying the next free port */
  strictPort?: boolean;
  /** Optional directory containing built Phase 3 Web Editor static assets */
  webDistDir?: string;
}

export interface RunningServer {
  port: number;
  host: string;
  url: string;
  workspaceDir: string;
  close: () => Promise<void>;
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, mcp-session-id',
  });
  res.end(body);
}

async function readBodyBuffer(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const buf = await readBodyBuffer(req);
  if (buf.length === 0) return {};
  return JSON.parse(buf.toString('utf8'));
}

function buildFallbackPreviewHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>MagicTable — Live Preview</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #f6f7f9; color: #1f2328; display: flex; height: 100vh; overflow: hidden; }
    aside { width: 250px; background: #fff; border-right: 1px solid #e5e7eb; display: flex; flex-direction: column; }
    aside header { padding: 14px 16px; border-bottom: 1px solid #e5e7eb; font-weight: 600; font-size: 13px; display: flex; justify-content: space-between; align-items: center; }
    #files { flex: 1; overflow-y: auto; padding: 8px; }
    .file-item { padding: 8px 10px; border-radius: 6px; cursor: pointer; font-size: 12px; margin-bottom: 4px; }
    .file-item:hover { background: #f3f4f6; }
    .file-item.active { background: #e8f1f8; font-weight: 600; }
    main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
    .toolbar { height: 46px; background: #fff; border-bottom: 1px solid #e5e7eb; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 12px; }
    .toolbar button { font-family: inherit; font-size: 11px; padding: 5px 10px; border: 1px solid #d1d5db; background: #fff; border-radius: 6px; cursor: pointer; }
    .toolbar button:hover { background: #f3f4f6; }
    .stage-wrap { flex: 1; display: flex; overflow: hidden; }
    #canvas { flex: 1; overflow: auto; display: flex; align-items: center; justify-content: center; padding: 28px; }
    #canvas svg { max-width: 100%; height: auto; box-shadow: 0 1px 4px rgba(0,0,0,0.06); border-radius: 8px; background: #fff; }
    #canvas [data-mt-node-id] { cursor: pointer; }
    #inspector { width: 300px; background: #fff; border-left: 1px solid #e5e7eb; padding: 14px 16px; overflow-y: auto; font-size: 12px; display: none; }
    #inspector.open { display: block; }
    #inspector h3 { margin: 0 0 8px; font-size: 13px; }
    #inspector pre { background: #f6f7f9; padding: 8px; border-radius: 6px; overflow-x: auto; font-size: 11px; white-space: pre-wrap; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 99px; background: #e8f4e8; color: #1f5120; font-size: 10px; }
  </style>
</head>
<body>
  <aside>
    <header><span>MagicTable</span><span class="badge" id="ws-status">live</span></header>
    <div id="files"></div>
  </aside>
  <main>
    <div class="toolbar">
      <div id="title">Select a *.mt.json diagram</div>
      <div>
        <button id="btn-svg">Export SVG</button>
        <button id="btn-png">Export PNG</button>
      </div>
    </div>
    <div class="stage-wrap">
      <div id="canvas"></div>
      <div id="inspector"></div>
    </div>
  </main>
  <script>
    let currentPath = null;
    let currentDoc = null;

    async function loadList() {
      const res = await fetch('/api/diagrams');
      const data = await res.json();
      const el = document.getElementById('files');
      el.innerHTML = '';
      data.files.forEach((f) => {
        const div = document.createElement('div');
        div.className = 'file-item' + (f.path === currentPath ? ' active' : '');
        div.textContent = f.path;
        div.onclick = () => openDiagram(f.path);
        el.appendChild(div);
      });
      if (!currentPath && data.files.length > 0) openDiagram(data.files[0].path);
    }

    async function openDiagram(p) {
      currentPath = p;
      const res = await fetch('/api/diagrams/file?path=' + encodeURIComponent(p));
      const data = await res.json();
      currentDoc = data.document;
      document.getElementById('title').textContent = data.document.meta.title + ' (' + p + ')';
      const canvas = document.getElementById('canvas');
      canvas.innerHTML = data.svg;
      canvas.querySelectorAll('[data-mt-toggle-macro]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const nodeId = btn.getAttribute('data-mt-toggle-macro');
          await fetch('/api/diagrams/file?path=' + encodeURIComponent(currentPath), {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ operations: [{ op: 'toggleExpand', id: nodeId }] })
          });
          openDiagram(currentPath);
        });
      });
      canvas.querySelectorAll('[data-mt-node-id]').forEach((el) => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const nid = el.getAttribute('data-mt-node-id');
          showInspector(nid);
        });
      });
      document.querySelectorAll('.file-item').forEach((d) => {
        d.classList.toggle('active', d.textContent === currentPath);
      });
    }

    function showInspector(nodeId) {
      if (!currentDoc) return;
      const node = currentDoc.nodes.find((n) => n.id === nodeId);
      const panel = document.getElementById('inspector');
      if (!node) { panel.classList.remove('open'); return; }
      panel.classList.add('open');
      const inspect = node.inspect || {};
      panel.innerHTML =
        '<h3>' + (node.label || node.id) + '</h3>' +
        '<div style="color:#666;margin-bottom:8px;">' + node.kind + (node.macroType ? ' · ' + node.macroType : '') + '</div>' +
        (inspect.tensorShape ? '<div><b>Tensor:</b> ' + inspect.tensorShape + '</div>' : '') +
        (inspect.paramsSummary ? '<div><b>Params:</b> ' + inspect.paramsSummary + '</div>' : '') +
        (inspect.sourceRef ? '<div><b>Source:</b> <code>' + inspect.sourceRef + '</code></div>' : '') +
        (inspect.notes ? '<p>' + inspect.notes + '</p>' : '') +
        '<pre>' + JSON.stringify(node, null, 2) + '</pre>';
    }

    document.getElementById('btn-svg').onclick = () => {
      if (currentPath) window.open('/api/diagrams/export?path=' + encodeURIComponent(currentPath) + '&format=svg');
    };
    document.getElementById('btn-png').onclick = () => {
      if (currentPath) window.open('/api/diagrams/export?path=' + encodeURIComponent(currentPath) + '&format=png&scale=2');
    };

    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'diagram:changed') {
        loadList();
        if (currentPath && (msg.path === currentPath || msg.absolutePath === currentPath)) {
          openDiagram(currentPath);
        }
      }
    };
    ws.onclose = () => { document.getElementById('ws-status').textContent = 'offline'; };
    loadList();
  </script>
</body>
</html>`;
}

export async function startLocalServer(
  opts: LocalServerOptions,
): Promise<RunningServer> {
  const workspaceDir = resolve(opts.workspaceDir);
  const host = opts.host ?? '127.0.0.1';
  const port = opts.port ?? 4310;
  const webDistDir = opts.webDistDir
    ? resolve(opts.webDistDir)
    : resolve(dirname(fileURLToPath(import.meta.url)), '../../web/dist');

  const sockets = new Set<WebSocket>();
  const broadcast = (payload: Record<string, unknown>) => {
    const raw = JSON.stringify(payload);
    for (const ws of sockets) {
      if (ws.readyState === ws.OPEN) {
        ws.send(raw);
      }
    }
  };

  // Watch *.mt.json files in workspaceDir for live sync with external MCP stdio edits
  const watcher = chokidar.watch(workspaceDir, {
    ignored: /(^|[/\\])(\.|node_modules|dist|coverage)/,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 40, pollInterval: 15 },
  });

  const notifyFile = (event: 'add' | 'change' | 'unlink', fullPath: string) => {
    if (!fullPath.endsWith('.mt.json')) return;
    broadcast({
      type: 'diagram:changed',
      event,
      path: toDisplayPath(workspaceDir, fullPath),
      absolutePath: fullPath,
      timestamp: Date.now(),
    });
  };

  watcher.on('add', (p) => notifyFile('add', p));
  watcher.on('change', (p) => notifyFile('change', p));
  watcher.on('unlink', (p) => notifyFile('unlink', p));

  const server = createServer(async (req, res) => {
    try {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, mcp-session-id',
        });
        res.end();
        return;
      }

      const parsedUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? `${host}:${port}`}`);
      const pathname = parsedUrl.pathname;

      // Streamable HTTP MCP endpoint (/mcp)
      if (pathname === '/mcp') {
        const mcpServer = createMagicTableMcpServer({
          workspaceDir,
          onDiagramMutated: (abs) => notifyFile('change', abs),
        });
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
        });
        await mcpServer.connect(transport);
        const body = req.method === 'POST' ? await readJsonBody(req) : undefined;
        await transport.handleRequest(req, res, body);
        res.on('close', () => {
          void transport.close();
          void mcpServer.close();
        });
        return;
      }

      // REST API routes
      if (pathname === '/api/health' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, version: '0.1.0', workspaceDir });
        return;
      }

      if (pathname === '/api/catalog' && req.method === 'GET') {
        sendJson(res, 200, getComponentCatalog());
        return;
      }

      if (pathname === '/api/diagrams' && req.method === 'GET') {
        const dirParam = parsedUrl.searchParams.get('dir');
        const scanDir = dirParam ? resolve(workspaceDir, dirParam) : workspaceDir;
        sendJson(res, 200, {
          workspaceDir: scanDir,
          files: listDiagramFiles(scanDir),
        });
        return;
      }

      if (pathname === '/api/diagrams/file') {
        const filePath = parsedUrl.searchParams.get('path');
        if (!filePath) {
          sendJson(res, 400, { error: 'Missing required query parameter "path"' });
          return;
        }

        if (req.method === 'GET') {
          const loaded = readDiagramFile(workspaceDir, filePath);
          const rendered = renderDiagramToSvg(loaded.document, {
            baseDir: loaded.baseDir,
            interactive: true,
            showMacroIndicators: parsedUrl.searchParams.get("indicators") !== "0",
          });
          sendJson(res, 200, {
            path: loaded.displayPath,
            absolutePath: loaded.absolutePath,
            document: loaded.document,
            svg: rendered.svg,
            layout: {
              width: rendered.width,
              height: rendered.height,
              nodes: rendered.layout.nodes,
              edges: rendered.layout.edges,
              stages: rendered.layout.stages,
              diagnostics: rendered.layout.diagnostics,
            },
          });
          return;
        }

        if (req.method === 'PUT' || req.method === 'POST') {
          const body = (await readJsonBody(req)) as Record<string, unknown>;
          const rawDoc = 'document' in body ? body.document : body;
          const saved = writeDiagramFile(workspaceDir, filePath, rawDoc);
          const rendered = renderDiagramToSvg(saved.document, {
            baseDir: saved.baseDir,
            interactive: true,
            showMacroIndicators: parsedUrl.searchParams.get("indicators") !== "0",
          });
          notifyFile('change', saved.absolutePath);
          sendJson(res, req.method === 'POST' ? 201 : 200, {
            path: saved.displayPath,
            absolutePath: saved.absolutePath,
            document: saved.document,
            svg: rendered.svg,
            layout: {
              width: rendered.width,
              height: rendered.height,
              nodes: rendered.layout.nodes,
              edges: rendered.layout.edges,
              stages: rendered.layout.stages,
              diagnostics: rendered.layout.diagnostics,
            },
          });
          return;
        }

        if (req.method === 'PATCH') {
          const body = (await readJsonBody(req)) as { operations?: unknown };
          const ops = DiagramPatchListSchema.parse(body.operations ?? body);
          const existing = readDiagramFile(workspaceDir, filePath);
          const next = applyDiagramPatches(existing.document, ops);
          const saved = writeDiagramFile(workspaceDir, existing.absolutePath, next);
          const rendered = renderDiagramToSvg(saved.document, {
            baseDir: saved.baseDir,
            interactive: true,
            showMacroIndicators: parsedUrl.searchParams.get("indicators") !== "0",
          });
          notifyFile('change', saved.absolutePath);
          sendJson(res, 200, {
            path: saved.displayPath,
            absolutePath: saved.absolutePath,
            document: saved.document,
            svg: rendered.svg,
            layout: {
              width: rendered.width,
              height: rendered.height,
              nodes: rendered.layout.nodes,
              edges: rendered.layout.edges,
              stages: rendered.layout.stages,
              diagnostics: rendered.layout.diagnostics,
            },
          });
          return;
        }
      }

      if (pathname === '/api/diagrams/render' && req.method === 'POST') {
        const body = (await readJsonBody(req)) as {
          document: unknown;
          baseDir?: string;
          interactive?: boolean;
          showMacroIndicators?: boolean;
        };
        const doc = DiagramDocumentSchema.parse(body.document ?? body);
        const rendered = renderDiagramToSvg(doc, {
          baseDir: body.baseDir ?? workspaceDir,
          interactive: body.interactive ?? true,
          showMacroIndicators: body.showMacroIndicators ?? true,
        });
        sendJson(res, 200, {
          svg: rendered.svg,
          layout: {
            width: rendered.width,
            height: rendered.height,
            nodes: rendered.layout.nodes,
            edges: rendered.layout.edges,
            stages: rendered.layout.stages,
            diagnostics: rendered.layout.diagnostics,
          },
        });
        return;
      }

      if (pathname === '/api/diagrams/export' && req.method === 'GET') {
        const filePath = parsedUrl.searchParams.get('path');
        if (!filePath) {
          sendJson(res, 400, { error: 'Missing required query parameter "path"' });
          return;
        }
        const format = parsedUrl.searchParams.get('format') === 'png' ? 'png' : 'svg';
        const scale = Number(parsedUrl.searchParams.get('scale') ?? '2') || 2;
        const transparent = parsedUrl.searchParams.get('transparent') === 'true';
        const bg = transparent ? 'transparent' : undefined;

        const loaded = readDiagramFile(workspaceDir, filePath);
        if (format === 'svg') {
          const out = renderDiagramToSvg(loaded.document, {
            baseDir: loaded.baseDir,
            background: bg,
          });
          res.writeHead(200, {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Content-Disposition': `inline; filename="${loaded.displayPath.replace(/\.mt\.json$/, '.svg')}"`,
          });
          res.end(out.svg);
          return;
        }
        const out = renderDiagramToPng(loaded.document, {
          baseDir: loaded.baseDir,
          scale,
          background: bg,
        });
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Access-Control-Allow-Origin': '*',
          'Content-Disposition': `inline; filename="${loaded.displayPath.replace(/\.mt\.json$/, '.png')}"`,
        });
        res.end(out.png);
        return;
      }

      if (pathname === '/api/assets' && req.method === 'POST') {
        const diagramPath = parsedUrl.searchParams.get('diagramPath');
        const filename = parsedUrl.searchParams.get('filename') ?? 'image.png';
        if (!diagramPath) {
          sendJson(res, 400, { error: 'Missing required query parameter "diagramPath"' });
          return;
        }
        const buf = await readBodyBuffer(req);
        const saved = saveDiagramAsset(workspaceDir, diagramPath, filename, buf);
        sendJson(res, 201, saved);
        return;
      }

      // Static Web Editor (Phase 3 dist) or built-in live preview fallback
      if (req.method === 'GET') {
        if (existsSync(join(webDistDir, 'index.html'))) {
          const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
          const candidate = resolve(webDistDir, rel);
          const fileToServe =
            candidate.startsWith(webDistDir) &&
            existsSync(candidate) &&
            statSync(candidate).isFile()
              ? candidate
              : join(webDistDir, 'index.html');
          const mime = MIME_TYPES[extname(fileToServe)] ?? 'application/octet-stream';
          res.writeHead(200, { 'Content-Type': mime });
          res.end(readFileSync(fileToServe));
          return;
        }

        if (pathname === '/' || pathname === '/index.html') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(buildFallbackPreviewHtml());
          return;
        }
      }

      sendJson(res, 404, { error: `Route not found: ${req.method} ${pathname}` });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      sendJson(res, 500, { error: message });
    }
  });

  const maxAttempts = port === 0 || opts.strictPort ? 1 : 20;
  let boundPort = port;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = port === 0 ? 0 : port + attempt;
    try {
      await new Promise<void>((resolveListen, rejectListen) => {
        server.once('error', rejectListen);
        server.listen(candidate, host, () => {
          server.off('error', rejectListen);
          resolveListen();
        });
      });
      boundPort = candidate;
      break;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'EADDRINUSE' && attempt < maxAttempts - 1) {
        continue;
      }
      await watcher.close();
      throw err;
    }
  }

  // WebSocket server on /ws for live hot-reload (attached after listen succeeds)
  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (ws) => {
    sockets.add(ws);
    ws.send(JSON.stringify({ type: 'connected', workspaceDir }));
    ws.on('close', () => sockets.delete(ws));
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : boundPort;
  const url = `http://${host}:${actualPort}`;

  return {
    port: actualPort,
    host,
    url,
    workspaceDir,
    close: async () => {
      await watcher.close();
      for (const ws of sockets) ws.close();
      await new Promise<void>((r) => wss.close(() => r()));
      await new Promise<void>((r) => server.close(() => r()));
    },
  };
}
