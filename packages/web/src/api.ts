import type { DiagramDocument, PatchOperation } from '@magictable/schema';
import type {
  ComponentCatalog,
  DiagramFileInfo,
  DiagramFileResponse,
  RenderPreviewResponse,
  WsDiagramEvent,
} from './types';

async function checkJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) msg = data.error;
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export async function fetchHealth(): Promise<{
  ok: boolean;
  version: string;
  workspaceDir: string;
}> {
  return checkJson(await fetch('/api/health'));
}

export async function fetchCatalog(): Promise<ComponentCatalog> {
  return checkJson(await fetch('/api/catalog'));
}

export async function fetchDiagramList(): Promise<{
  workspaceDir: string;
  files: DiagramFileInfo[];
}> {
  return checkJson(await fetch('/api/diagrams'));
}

export async function fetchDiagram(
  path: string,
  showMacroIndicators = true,
): Promise<DiagramFileResponse> {
  const q = new URLSearchParams({
    path,
    indicators: showMacroIndicators ? '1' : '0',
  });
  return checkJson(await fetch(`/api/diagrams/file?${q.toString()}`));
}

export async function saveDiagram(
  path: string,
  document: DiagramDocument,
  showMacroIndicators = true,
): Promise<DiagramFileResponse> {
  const q = new URLSearchParams({
    path,
    indicators: showMacroIndicators ? '1' : '0',
  });
  return checkJson(
    await fetch(`/api/diagrams/file?${q.toString()}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document }),
    }),
  );
}

export async function createDiagram(
  path: string,
  document: DiagramDocument,
  showMacroIndicators = true,
): Promise<DiagramFileResponse> {
  const q = new URLSearchParams({
    path,
    indicators: showMacroIndicators ? '1' : '0',
  });
  return checkJson(
    await fetch(`/api/diagrams/file?${q.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ document }),
    }),
  );
}

export async function patchDiagram(
  path: string,
  operations: PatchOperation[],
  showMacroIndicators = true,
): Promise<DiagramFileResponse> {
  const q = new URLSearchParams({
    path,
    indicators: showMacroIndicators ? '1' : '0',
  });
  return checkJson(
    await fetch(`/api/diagrams/file?${q.toString()}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operations }),
    }),
  );
}

export async function renderPreview(
  document: DiagramDocument,
  opts?: { baseDir?: string; showMacroIndicators?: boolean },
): Promise<RenderPreviewResponse> {
  return checkJson(
    await fetch('/api/diagrams/render', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        document,
        baseDir: opts?.baseDir,
        interactive: true,
        showMacroIndicators: opts?.showMacroIndicators ?? true,
      }),
    }),
  );
}

export async function uploadAsset(
  diagramPath: string,
  file: File,
): Promise<{ relativeSrc: string; absolutePath: string }> {
  const q = new URLSearchParams({
    diagramPath,
    filename: file.name || 'image.png',
  });
  const buf = await file.arrayBuffer();
  return checkJson(
    await fetch(`/api/assets?${q.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: buf,
    }),
  );
}

export function getExportUrl(
  path: string,
  format: 'svg' | 'png',
  scale = 2,
  transparent = false,
): string {
  const q = new URLSearchParams({
    path,
    format,
    scale: String(scale),
    transparent: transparent ? 'true' : 'false',
  });
  return `/api/diagrams/export?${q.toString()}`;
}

export async function fetchExportBlob(
  path: string,
  format: 'svg' | 'png',
  scale = 2,
  transparent = false,
): Promise<Blob> {
  const res = await fetch(getExportUrl(path, format, scale, transparent));
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  return res.blob();
}

export function connectLiveSync(
  onEvent: (event: WsDiagramEvent) => void,
  onStatus: (status: 'connecting' | 'live' | 'offline') => void,
): () => void {
  let disposed = false;
  let retryMs = 800;
  let timer: number | undefined;
  let ws: WebSocket | null = null;

  const open = () => {
    if (disposed) return;
    onStatus('connecting');
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    ws = new WebSocket(url);

    ws.onopen = () => {
      retryMs = 800;
      onStatus('live');
    };

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data)) as WsDiagramEvent;
        onEvent(parsed);
      } catch {
        // ignore malformed frames
      }
    };

    ws.onclose = () => {
      if (disposed) return;
      onStatus('offline');
      timer = window.setTimeout(() => {
        retryMs = Math.min(8000, Math.round(retryMs * 1.5));
        open();
      }, retryMs);
    };

    ws.onerror = () => {
      ws?.close();
    };
  };

  open();

  return () => {
    disposed = true;
    if (timer !== undefined) window.clearTimeout(timer);
    ws?.close();
  };
}
