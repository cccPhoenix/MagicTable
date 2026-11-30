#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { renderDiagramToPng, renderDiagramToSvg } from '@magictable/renderer';
import { startLocalServer } from './http.js';
import { startMcpStdioServer } from './mcp.js';
import { listDiagramFiles, readDiagramFile } from './workspace.js';

function parseFlags(args: string[]): { positionals: string[]; flags: Record<string, string | boolean> } {
  const positionals: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    } else {
      positionals.push(a);
    }
  }
  return { positionals, flags };
}

function printHelp(): void {
  console.log(`MagicTable CLI — Academic Model Architecture Diagram Studio

Usage:
  magictable start [dir] [--port 4310] [--host 127.0.0.1]
      Start local Web UI, REST API, WebSocket live sync, and Streamable HTTP MCP (/mcp).

  magictable mcp [dir]
      Start standard stdio MCP server for AI agents (Antigravity, Claude Code, Cursor).

  magictable export <file.mt.json> [--format svg|png] [--scale 2] [--transparent] [--out <path>]
      Export a *.mt.json diagram to tight-cropped SVG or high-DPI PNG.

  magictable render-examples [dir]
      Render all *.mt.json files in [dir] (default: ./examples) into <dir>/rendered/.
`);
}

async function main(): Promise<void> {
  const [, , cmd, ...rest] = process.argv;
  const { positionals, flags } = parseFlags(rest);

  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    printHelp();
    return;
  }

  switch (cmd) {
    case 'start': {
      const dir = resolve(positionals[0] ?? process.cwd());
      const requestedPort = Number(flags.port ?? 4310);
      const host = typeof flags.host === 'string' ? flags.host : '127.0.0.1';
      const strictPort = Boolean(flags['strict-port']);
      const running = await startLocalServer({
        workspaceDir: dir,
        port: requestedPort,
        host,
        strictPort,
      });
      if (requestedPort > 0 && running.port !== requestedPort) {
        console.log(
          `Port ${requestedPort} is in use; automatically switched to ${running.port}.`,
        );
      }
      console.log(`MagicTable server running at ${running.url}`);
      console.log(`  Workspace : ${running.workspaceDir}`);
      console.log(`  REST API  : ${running.url}/api/diagrams`);
      console.log(`  WebSocket : ws://${running.host}:${running.port}/ws`);
      console.log(`  MCP HTTP  : ${running.url}/mcp`);
      break;
    }

    case 'mcp': {
      const dir = resolve(positionals[0] ?? process.cwd());
      await startMcpStdioServer(dir);
      break;
    }

    case 'export': {
      const inputFile = positionals[0];
      if (!inputFile) {
        console.error('Error: missing input *.mt.json file path.');
        process.exit(1);
      }
      const format = flags.format === 'png' ? 'png' : 'svg';
      const scale = Number(flags.scale ?? 2);
      const transparent = Boolean(flags.transparent);
      const loaded = readDiagramFile(process.cwd(), inputFile);
      const defaultOut = loaded.absolutePath.replace(/\.mt\.json$/, `.${format}`);
      const outPath = typeof flags.out === 'string' ? resolve(flags.out) : defaultOut;
      mkdirSync(dirname(outPath), { recursive: true });

      const bg = transparent ? 'transparent' : undefined;
      if (format === 'svg') {
        const res = renderDiagramToSvg(loaded.document, { baseDir: loaded.baseDir, background: bg });
        writeFileSync(outPath, res.svg, 'utf8');
        console.log(`Exported SVG (${res.width}x${res.height}) -> ${outPath}`);
      } else {
        const res = renderDiagramToPng(loaded.document, {
          baseDir: loaded.baseDir,
          scale,
          background: bg,
        });
        writeFileSync(outPath, res.png);
        console.log(
          `Exported PNG (${res.pixelWidth}x${res.pixelHeight}px) -> ${outPath}`,
        );
      }
      break;
    }

    case 'render-examples': {
      const dir = resolve(positionals[0] ?? 'examples');
      const outDir = resolve(dir, 'rendered');
      mkdirSync(outDir, { recursive: true });
      const files = listDiagramFiles(dir);
      for (const f of files) {
        const loaded = readDiagramFile(dir, f.absolutePath);
        const pngRes = renderDiagramToPng(loaded.document, {
          baseDir: loaded.baseDir,
          scale: 2,
        });
        const stem = basename(f.absolutePath, '.mt.json');
        writeFileSync(resolve(outDir, `${stem}.svg`), pngRes.svg, 'utf8');
        writeFileSync(resolve(outDir, `${stem}.png`), pngRes.png);
        console.log(
          `Rendered ${stem} (${pngRes.width}x${pngRes.height}, diagnostics=${pngRes.layout.diagnostics.length})`,
        );
      }
      break;
    }

    default:
      console.error(`Unknown command: ${cmd}`);
      printHelp();
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
