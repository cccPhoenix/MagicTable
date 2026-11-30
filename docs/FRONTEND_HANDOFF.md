# Phase 3 Frontend Handoff (`packages/web`)

Phase 1 (`@magictable/schema`, `@magictable/renderer`) and Phase 2 (`@magictable/server`, MCP, CLI, Skill, Examples) are complete and tested.

This document specifies the exact contract for building the interactive Web Canvas Editor in `packages/web` (React + Vite + Tailwind + Zustand).

---

## 1. Hosting & Development Setup

- When built into `packages/web/dist/`, `@magictable/server` (`packages/server/src/http.ts`) **automatically detects and serves `packages/web/dist/index.html`** at `http://127.0.0.1:4310/`.
- During Vite dev mode (`vite` on e.g. `:5173`), proxy `/api`, `/ws`, and `/mcp` to `http://127.0.0.1:4310`.

---

## 2. Backend REST API & WebSocket Contract

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | `{ ok, version, workspaceDir }` |
| `/api/catalog` | `GET` | Full `{ primitives, macros, themes }` catalog (use `macros[].paramSchema` to auto-generate Inspector parameter sliders/selects/toggles!) |
| `/api/diagrams` | `GET` | `{ workspaceDir, files: DiagramFileInfo[] }` for left file switcher sidebar |
| `/api/diagrams/file?path=<p>` | `GET` | `{ path, absolutePath, document, svg, layout }` (`interactive: true`, `showMacroIndicators: true`) |
| `/api/diagrams/file?path=<p>` | `PUT` | Persist full edited `DiagramDocument` (`{ document }`), returns updated `{ path, document, svg, layout }` |
| `/api/diagrams/file?path=<p>` | `POST` | Create new `*.mt.json` diagram |
| `/api/diagrams/file?path=<p>` | `PATCH` | Apply `PatchOperation[]` (`{ operations }`) — e.g. `toggleExpand`, `updateNode`, `ungroupMacro`, `clearLayoutOverrides` |
| `/api/diagrams/render` | `POST` | Stateless live render preview while dragging/editing (`{ document, baseDir }`) → `{ svg, layout }` |
| `/api/diagrams/export?path=<p>&format=svg\|png&scale=2&transparent=false` | `GET` | Direct SVG / high-DPI PNG download |
| `/api/assets?diagramPath=<p>&filename=<name>` | `POST` | Upload dropped image binary → returns `{ relativeSrc: "assets/...", absolutePath }` |
| `/ws` | `WS` | Live file watcher events: `{ type: "diagram:changed", event, path, absolutePath, timestamp }` |

---

## 3. Interactive SVG Data Attributes & Layout Coordinates

The pure SVG returned by `/api/diagrams/file` and `/api/diagrams/render` includes deterministic hit-test hooks AND exact `layout.nodes` / `layout.edges` geometry:

- Every node `<g>` has:
  - `data-mt-node-id="<node.id>"`
  - `data-mt-kind="<node.kind>"`
  - `data-mt-macro-id="<parentMacroId>"` (on internal children of expanded macros)
  - `data-mt-macro-expanded="true"` (on expanded macro wrapper)
- Macro collapse/expand buttons inside SVG have `data-mt-toggle-macro="<macroNodeId>"`.
- Every edge `<g>` has `data-mt-edge-id="<edge.id>"`.
- `layout.nodes` contains exact `{ id, rect: { x, y, width, height }, zIndex, isExpandedMacroWrapper }` for drawing selection boxes, resize handles, port anchors, and magnetic snap guides!

---

## 4. Recommended UX & Visual Polish Targets for `packages/web`

1. **Aesthetic**: Match the calm, crisp academic studio look of the diagrams themselves (subtle light-neutral dot grid canvas, hairline borders, crisp monospace + sans pairing, zero visual clutter so the diagram stays hero).
2. **Core Canvas Interactions**:
   - Pan (Space+drag / middle-click / trackpad scroll) & Zoom (Cmd/Ctrl+wheel, Fit-to-View, 100% reset).
   - Select node/edge (click, Shift multi-select, marquee box) with selection handles overlaid in canvas SVG coordinates.
   - **Drag to reposition** with **magnetic alignment snap guides** (center X/Y, edges, equal spacing) → writes `layout: { ...node.layout, x, y, pinned: true }` cleanly into the document.
   - **One-click Tidy / Auto-Layout** button → calls `PATCH` with `{ op: "clearLayoutOverrides" }`.
   - **Drag-to-connect** from node ports (top/bottom/left/right) to create edges, and drag edge midpoints to create `waypoints`.
   - **Local undo/redo stack** (Zustand temporal history, Cmd+Z / Cmd+Shift+Z).
   - **Drag-and-drop local image upload** onto canvas / image nodes via `POST /api/assets`.
3. **Left Sidebar**:
   - Workspace `*.mt.json` switcher + "+ New Diagram" (with template picker from `examples/` or blank)
   - Component Palette grouped by Primitives & the 3 Macro categories (`LLM/VLM/VLA`, `Vision & Backbones`, `Diffusion & Flow`) — click or drag onto canvas!
4. **Right Inspector Drawer (Reading + Editing Dual Purpose)**:
   - **Inspect / Study Tab**: Clean display & editing of `tensorShape`, `paramsSummary`, `sourceRef`, `hyperparameters`, and Markdown `notes`.
   - **Macro Parameters Section** (auto-rendered from `/api/catalog` `paramSchema`): live controls for `layers`, `attention`, `norm`, `ffn`, `variant`, `skip`, `experts`, `topK`, etc. + **"Collapse / Expand"** and **"Ungroup into Primitives"** buttons!
   - **Style Section**: Semantic `role` swatch picker (locked to current theme tokens), Theme switcher (`academic-pastel`, `neurips-clean`, `monochrome-ink`, `warm-notebook`), dashed toggle, and optional per-element color override.
5. **Top Toolbar**:
   - Diagram title, Theme quick-switcher, Live Sync badge (`WS connected` + subtle toast when AI updates via MCP!), Diagnostics pill (click to highlight any `OVERLAP` / `LABEL_CLIP`), **Copy PNG/SVG to Clipboard**, **Export SVG**, **Export PNG (2×/3×, white/transparent)**.
