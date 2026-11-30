import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { parseDiagramDocument, type DiagramDocument } from '@magictable/schema';

export interface DiagramFileInfo {
  /** Path relative to workspaceDir (or absolute if outside workspace) */
  path: string;
  absolutePath: string;
  name: string;
  title: string;
  theme: string;
  nodeCount: number;
  updatedAt: string;
}

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  '.next',
  '.magictable-cache',
  'coverage',
]);

export function resolveDiagramPath(workspaceDir: string, inputPath: string): string {
  const normalized = inputPath.endsWith('.mt.json')
    ? inputPath
    : inputPath.endsWith('.json')
      ? inputPath
      : `${inputPath}.mt.json`;
  return isAbsolute(normalized) ? resolve(normalized) : resolve(workspaceDir, normalized);
}

export function toDisplayPath(workspaceDir: string, absolutePath: string): string {
  const rel = relative(workspaceDir, absolutePath);
  if (rel && !rel.startsWith('..') && !isAbsolute(rel)) {
    return rel;
  }
  return absolutePath;
}

export function listDiagramFiles(rootDir: string): DiagramFileInfo[] {
  const absRoot = resolve(rootDir);
  if (!existsSync(absRoot)) return [];

  const results: DiagramFileInfo[] = [];

  function walk(dir: string) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name) && !entry.name.startsWith('.')) {
          walk(join(dir, entry.name));
        }
      } else if (entry.isFile() && entry.name.endsWith('.mt.json')) {
        const full = join(dir, entry.name);
        try {
          const stat = statSync(full);
          const raw = JSON.parse(readFileSync(full, 'utf8'));
          const doc = parseDiagramDocument(raw);
          results.push({
            path: toDisplayPath(absRoot, full),
            absolutePath: full,
            name: entry.name.replace(/\.mt\.json$/, ''),
            title: doc.meta.title,
            theme: doc.meta.theme,
            nodeCount: doc.nodes.length,
            updatedAt: stat.mtime.toISOString(),
          });
        } catch {
          // Include unreadable/corrupt file with minimal info so user can inspect it
          results.push({
            path: toDisplayPath(absRoot, full),
            absolutePath: full,
            name: entry.name.replace(/\.mt\.json$/, ''),
            title: `(invalid JSON) ${entry.name}`,
            theme: 'academic-pastel',
            nodeCount: 0,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
  }

  walk(absRoot);
  results.sort((a, b) => a.path.localeCompare(b.path));
  return results;
}

export function readDiagramFile(
  workspaceDir: string,
  filePath: string,
): { absolutePath: string; displayPath: string; baseDir: string; document: DiagramDocument } {
  const absolutePath = resolveDiagramPath(workspaceDir, filePath);
  if (!existsSync(absolutePath)) {
    throw new Error(`Diagram file not found: ${absolutePath}`);
  }
  const raw = JSON.parse(readFileSync(absolutePath, 'utf8'));
  const document = parseDiagramDocument(raw);
  return {
    absolutePath,
    displayPath: toDisplayPath(workspaceDir, absolutePath),
    baseDir: dirname(absolutePath),
    document,
  };
}

export function writeDiagramFile(
  workspaceDir: string,
  filePath: string,
  doc: unknown,
): { absolutePath: string; displayPath: string; baseDir: string; document: DiagramDocument } {
  const document = parseDiagramDocument(doc);
  const absolutePath = resolveDiagramPath(workspaceDir, filePath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  return {
    absolutePath,
    displayPath: toDisplayPath(workspaceDir, absolutePath),
    baseDir: dirname(absolutePath),
    document,
  };
}

export function saveDiagramAsset(
  workspaceDir: string,
  diagramPath: string,
  filename: string,
  data: Buffer,
): { relativeSrc: string; absolutePath: string } {
  const diagramAbs = resolveDiagramPath(workspaceDir, diagramPath);
  const assetsDir = join(dirname(diagramAbs), 'assets');
  mkdirSync(assetsDir, { recursive: true });

  const safeBase = basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
  const finalName = extname(safeBase) ? safeBase : `${safeBase}.png`;
  const target = join(assetsDir, finalName);
  writeFileSync(target, data);

  return {
    relativeSrc: `assets/${finalName}`,
    absolutePath: target,
  };
}
