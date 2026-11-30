<div align="center">
  <img src="docs/assets/logo-banner.png" alt="MagicTable — Academic Model Architecture Studio" width="100%" />

  <p>
    <strong>English</strong> | <a href="./README.zh-CN.md">简体中文</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 20" />
    <img src="https://img.shields.io/badge/MCP-Native%20(stdio%20%2B%20HTTP)-1F2328?style=flat-square" alt="MCP Native" />
    <img src="https://img.shields.io/badge/Renderer-Pure%20SVG%20%2B%20MathJax%20%2B%20resvg-507285?style=flat-square" alt="Pure SVG + MathJax + resvg" />
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-A6CDE0?style=flat-square&labelColor=1F2328" alt="MIT License" /></a>
  </p>

  <p>
    <strong>Publication-grade vector model architecture diagram studio for ML researchers &amp; engineers.</strong><br />
    AI drafts v1 via MCP with a built-in visual self-check loop · Humans refine live in a vector canvas · Stored as clean, Git-friendly <code>*.mt.json</code> files.
  </p>
</div>

---

## Why MagicTable?

Most deep learning architecture figures are trapped between two painful extremes: hand-nudging brittle boxes in general-purpose slide tools (impossible to diff, painful to update when a model changes) or generating generic graphviz/Mermaid flowcharts that never look like a NeurIPS, ICML, or π0.5 paper figure.

**MagicTable** bridges both worlds with an **AI-first, human-refinable vector studio**:

- **Paper-grade aesthetics by default** — Low-saturation pastel blocks (`#A6CDE0`, `#FCE1DF`, `#FFF7C4`, `#D8EAD2`), crisp thin dark borders (`#2B2F36`), monospace/sans typography, native inline `$LaTeX$` math rendered to pure SVG paths via MathJax, and headless Retina PNG export via Rust `resvg`.
- **AI draws v1 with visual self-checking** — Coding agents (Antigravity, Claude Code, Cursor) connect over **MCP** (stdio or Streamable HTTP), inspect the built-in component catalog, author semantic diagrams, and call `render_preview` to visually inspect the actual PNG + overlap/clipping diagnostics before handing the figure to you.
- **Live vector canvas for effortless polish** — Open the local Web Studio (`magictable start`) to drag with magnetic snap guides, expand/collapse parametric ML macros (`TransformerBlock`, `MoELayer`, `ResNetBlock`, `DiTBlock`, `UNetStage`, etc.), re-wire ports, drop local image assets, and export crisp SVG/PNG — with instant two-way WebSocket hot-reload (`MCP sync`) that preserves your manual layout overrides.
- **Built for reading & studying models** — Every module and connector carries rich `inspect` metadata (`tensorShape`, `paramsSummary`, `sourceRef`, `hyperparameters`, `notes`) stored alongside clean, diffable `*.mt.json` files right inside your repository.

---

## Live Product Demo

<div align="center">
  <img src="docs/assets/demo.gif" alt="MagicTable Interactive Studio Walkthrough" width="100%" />
  <p>
    <sub>Real-time walkthrough recorded from the MagicTable Web Studio · <a href="docs/assets/demo.mp4"><strong>Watch Full HD Demo Video (MP4)</strong></a></sub>
  </p>
</div>

### Studio Interface Highlights

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="docs/assets/ui-studio.png"><img src="docs/assets/ui-studio.png" alt="MagicTable Studio Canvas" width="100%" /></a>
      <p align="center"><strong>Vector Studio &amp; Live MCP Sync</strong><br /><sub>Dot-grid canvas, workspace file tree, theme switcher, layout diagnostics badge, and 1-click SVG/PNG export.</sub></p>
    </td>
    <td width="33%" valign="top">
      <a href="docs/assets/ui-inspect.png"><img src="docs/assets/ui-inspect.png" alt="Module Inspector & Study Metadata" width="100%" /></a>
      <p align="center"><strong>Parametric Macro &amp; Study Inspector</strong><br /><sub>Live macro parameters, tensor shapes, <code>sourceRef</code> code links, hyperparameters, style overrides, and raw JSON.</sub></p>
    </td>
    <td width="33%" valign="top">
      <a href="docs/assets/ui-components.png"><img src="docs/assets/ui-components.png" alt="Component Palette" width="100%" /></a>
      <p align="center"><strong>Primitives &amp; ML Macro Palette</strong><br /><sub>Click or drag 10 paper primitives and 11 parametric ML macros grouped across LLM/VLA, Vision, and Diffusion.</sub></p>
    </td>
  </tr>
</table>

---

## Example Gallery

All four examples below live in [`examples/`](./examples) and are rendered directly by MagicTable's headless SVG + MathJax + `resvg` pipeline with zero browser dependency.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/assets/examples/pi05-vla.png"><img src="docs/assets/examples/pi05-vla.png" alt="pi0.5 Vision-Language-Action Architecture" width="100%" /></a>
      <h4><a href="./examples/pi05-vla.mt.json">π0.5 Vision-Language-Action (VLA)</a></h4>
      <p>Dual-stage <code>pre-training</code> / <code>post-training &amp; inference</code> schematic separated by a dashed divider. Combines <code>VLMBackbone</code> (with internal zigzag phase split), overlapping <code>ActionExpert (300M)</code>, 3-camera <code>trapezoid</code> vision encoders, <code>image_strip</code> inputs, stacked pastel <code>pill_stack</code> prompts/outputs, and 4-wire bundled flow arrows.</p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/assets/examples/transformer-moe.png"><img src="docs/assets/examples/transformer-moe.png" alt="Sparse MoE Transformer LLM" width="100%" /></a>
      <h4><a href="./examples/transformer-moe.mt.json">Sparse MoE Transformer LLM</a></h4>
      <p>Expanded <code>TransformerBlock (32×)</code> revealing Pre-RMSNorm, GQA Attention, MoE Feed-Forward, and orthogonal residual skip paths alongside a 5×5 causal <code>matrix_grid</code> mask, inline <code>$LaTeX$</code> tensor labels, and an expanded <code>MoELayer</code> (Top-2 of 8 routed experts + 1 shared expert).</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/assets/examples/resnet-unet.png"><img src="docs/assets/examples/resnet-unet.png" alt="ResNet Bottleneck and U-Net Pyramid" width="100%" /></a>
      <h4><a href="./examples/resnet-unet.mt.json">ResNet Bottleneck &amp; Attention U-Net</a></h4>
      <p>Side-by-side demonstration of <strong>expand vs. collapse</strong> on <code>ResNetBlock</code> (expanded <code>3×</code> Bottleneck with 1×1 Conv projection shortcut vs. collapsed <code>6×</code> stage block) paired with an expanded 3-level <code>UNetStage</code> featuring horizontal skip connections and bottleneck self-attention.</p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/assets/examples/dit-flow.png"><img src="docs/assets/examples/dit-flow.png" alt="Latent DiT and Flow Matching Pipeline" width="100%" /></a>
      <h4><a href="./examples/dit-flow.mt.json">Latent DiT + Flow Matching (NeurIPS Clean)</a></h4>
      <p>Rendered in the crisp sans-serif <code>neurips-clean</code> theme across three stages: expanded <code>VAEEncDec</code> Encoder with KL reparameterization (<code>$z = \mu + \sigma \odot \epsilon$</code>), collapsed <code>ViTPatchify</code>, expanded <code>DiTBlock (28×, AdaLN-Zero)</code>, and an iterative <code>DiffusionFlow</code> Euler ODE sampler loop.</p>
    </td>
  </tr>
</table>

---

## Feature Deep-Dive

### 1. Interactive Web Canvas Editor

Run `magictable start` to launch the React 19 + Zustand + Tailwind v4 studio backed by the exact same server-side SVG layout engine:

- **Smooth Pan & Zoom** — Drag the background, hold `Space` + drag, middle-click drag, or two-finger trackpad scroll to pan; `Cmd/Ctrl + Scroll` zooms cleanly around the cursor (`0.2×–3.0×`), with instant Fit-to-View (`Cmd/Ctrl + 0`).
- **Magnetic Snap Alignment Guides** — Dragging a node snaps within `6px` to center axes and outer edges of peer modules with live guide lines; hold `Alt` to bypass snap for free placement.
- **Smart `dx/dy` Nudge Inheritance** — Nudging an auto-laid-out node stores relative `layout.dx` / `layout.dy` offsets instead of breaking semantic grid or `anchorTo` constraints; anchored captions, vision encoders, and straddling modules move harmoniously with their parent.
- **4-Corner Resize & Port-to-Port Wiring** — Resize any selected module via its 4 corner handles (`nw`, `ne`, `sw`, `se`, 4px grid snap) and drag from any of its 4 ports (`top`, `bottom`, `left`, `right`) to wire new connectors.
- **Interactive Edge Waypoints & Rich Routing** — Click any connector to drag existing waypoints or pull the midpoint handle to insert new bends. Supports 5 routing modes (`orthogonal`, `vertical`, `horizontal`, `straight`, `curved`), 3 stroke styles (`solid`, `dashed`, `dotted`), arrowheads (`end`, `start`, `both`, `none`), parallel arrow bundles (`bundleCount` 1–8 + `bundleSpread`), and orthogonal `detour` wrap-arounds.
- **Multi-Selection & Shift Marquee** — `Shift + Drag` on empty canvas marquee-selects multiple nodes (or `Shift + Click` individual nodes) to move, duplicate, reset layout, or delete as a group.
- **Drag-and-Drop Palette & Image Asset Upload** — Click or drag primitives and macros from the left `Components` sidebar; drag local images (`.png`, `.jpg`, `.webp`, `.svg`, `.gif`) straight from Finder/Explorer onto the canvas or an image node to automatically save them into the sibling `assets/` folder via `POST /api/assets`.
- **50-Step Undo/Redo, Live Diagnostics & Export** — Includes full history stack, one-click **Tidy** auto-layout, interactive layout diagnostics popover (`OVERLAP`, `LABEL_CLIP`, `DANGLING_EDGE`, `ANCHOR_MISSING`) that highlights offending nodes on hover/click, real-time WebSocket `MCP sync`, 1-click Copy 2× PNG to clipboard, and tight-cropped Vector SVG / PNG (2×, 3× Ultra HD, Transparent) exports.

#### Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Space + Drag` / Background Drag / Middle Drag | Pan canvas |
| `Cmd/Ctrl + Scroll` (or trackpad pinch) | Zoom around cursor (`0.2×–3.0×`) |
| `Cmd/Ctrl + 0` | Fit diagram cleanly to viewport |
| `Shift + Drag` (on canvas background) | Marquee multi-select nodes |
| `Shift + Click` (on node) | Toggle node in multi-selection |
| `Double-click` (on macro node) | Expand / collapse macro internals |
| `Alt + Drag` (on node) | Move freely without magnetic snap guides |
| `Arrow Keys` / `Shift + Arrow Keys` | Precision nudge selected node(s) by `4px` / `12px` |
| `Cmd/Ctrl + Z` / `Cmd/Ctrl + Shift + Z` | Undo / Redo (50-step history) |
| `Cmd/Ctrl + D` | Duplicate selected node(s) |
| `Backspace` / `Delete` | Delete selected node(s) or connector |
| `Escape` | Clear selection / cancel active drag |

---

### 2. Built-in Components: 10 Paper Primitives & 11 Parametric ML Macros

#### 10 Paper Primitives

| Kind | Display Name | Key Fields & Use Case |
| :--- | :--- | :--- |
| `block` | Module Block | Rounded rectangle with `label`, `subtitle`, optional corner `badge` (`12×`), `stackDepth` (`1–4`), `alignText`. |
| `trapezoid` | Trapezoid Encoder / Projector | Tapered encoder/decoder block with `direction` (`up\|down\|left\|right`), `taperRatio` (`0.3–0.95`), `count` (`1–8` for multi-camera vision encoders), `itemGap`. |
| `token_strip` | Token Sequence Strip | Rounded token sequence bar (`rows` 1–4, `tokenCount` 2–24, explicit `tokens`), optional centered white `overlayLabel`/`overlaySubtitle`, optional phase `splitAt` (`solid\|dashed\|zigzag`), `orientation`. |
| `pill_stack` | Stacked Prompt / Output Pills | Vertically aligned pastel pills (`items` with text `label` or numeric `tokens`, per-item `role` & `dashed`) with optional `left`/`right` external `sideLabel`s. |
| `matrix_grid` | Attention Mask / Tensor Grid | `causal`, `bidirectional`, `block_causal`, `diagonal`, `custom`, or `table` matrix grids (`rows`/`cols` 1–16, `blockSize`, `cells`, `rowLabels`/`colLabels`). |
| `operator` | Math Operator Node | Compact `circle` or `pill` operator for `+`, `×`, `⊕`, `Concat`, `Norm`, `Softmax`. |
| `image` | Image Thumbnail | Rounded-corner local image node resolved from sibling `assets/` (`src`, `caption`, `fallbackLabel`, `aspectRatio`). |
| `image_strip` | Image Thumbnail Strip | Aligned horizontal row of 1–8 rounded-corner thumbnails (`images`, `itemWidth`, `itemHeight`, `gap`) with shared `caption`. |
| `group` | Group Container | `dashed` or solid frame enclosing child nodes (`padding`, `labelPosition`: `top-left\|top-center\|bottom-center`). |
| `label` | Clean Text / Math Label | Borderless annotation supporting inline `$LaTeX$` expressions (`align`: `left\|center\|right`). |

#### 11 Parametric Model Macros

Every macro renders either as a compact **collapsed** overview block or as a live **expanded** sub-graph (double-click on canvas, click the `+`/`-` badge, use the Inspector, or call `toggle_expand` via MCP). You can also **Ungroup** (`ungroupMacro`) any macro to permanently convert it into individually editable primitives with external edges re-wired to its entry/exit nodes.

| Domain | Macro Type | Default Role | Configurable Parameters (Defaults) |
| :--- | :--- | :--- | :--- |
| **LLM / VLM / VLA** | `TransformerBlock` | `backbone` | `layers` (`12`), `attention` (`GQA` \| `Causal MHA` \| `Bidirectional` \| `Cross-Attn` \| `MLA`), `norm` (`Pre-RMSNorm` \| `Pre-LayerNorm` \| `Post-LayerNorm`), `ffn` (`SwiGLU` \| `MLP` \| `MoE`), `residual` (`true`) |
| **LLM / VLM / VLA** | `VLMBackbone` | `backbone` | `tokenRows` (`2`), `tokenCount` (`14`), `splitAt` (`0`), `splitStyle` (`zigzag` \| `dashed` \| `solid`), `visionTokens` (`true`) |
| **LLM / VLM / VLA** | `MoELayer` | `expert` | `experts` (`8`), `topK` (`2`), `sharedExperts` (`1`), `router` (`"Top-k Gate"`) |
| **LLM / VLM / VLA** | `ActionExpert` | `expert` | `paramsLabel` (`"300M"`), `tokenCount` (`4`), `conditioning` (`KV-Cache` \| `Cross-Attn` \| `AdaLN`), `objective` (`Flow Matching` \| `DDPM` \| `DDIM`) |
| **Vision & Backbones** | `ResNetBlock` | `vision` | `variant` (`Bottleneck` \| `Basic`), `layers` (`3`), `skip` (`Identity` \| `1×1 Conv`), `activation` (`ReLU` \| `GELU` \| `SiLU`), `norm` (`BatchNorm` \| `GroupNorm` \| `LayerNorm`) |
| **Vision & Backbones** | `ViTPatchify` | `vision` | `patchSize` (`16`), `grid` (`"14×14"`), `clsToken` (`true`), `posEmbed` (`2D RoPE` \| `Learnable` \| `SinCos`) |
| **Vision & Backbones** | `UNetStage` | `backbone` | `depth` (`3`), `skipConnections` (`true`), `bottleneckAttn` (`true`), `baseChannels` (`64`) |
| **Vision & Backbones** | `MLPBlock` | `accent` | `hiddenLayers` (`2`), `activation` (`GELU` \| `SiLU` \| `ReLU` \| `SwiGLU`), `norm` (`LayerNorm` \| `RMSNorm` \| `None`), `dropout` (`false`) |
| **Diffusion & Flow** | `DiTBlock` | `attention` | `layers` (`28`), `conditioning` (`AdaLN-Zero` \| `Cross-Attn` \| `In-Context`), `heads` (`16`), `ffn` (`MLP` \| `SwiGLU` \| `MoE`) |
| **Diffusion & Flow** | `DiffusionFlow` | `action` | `objective` (`Flow Matching` \| `ε-prediction` \| `v-prediction` \| `x0-prediction`), `steps` (`10`), `solver` (`Euler ODE` \| `DDIM` \| `DPM-Solver` \| `Heun`) |
| **Diffusion & Flow** | `VAEEncDec` | `surface` | `mode` (`Autoencoder` \| `Encoder` \| `Decoder`), `latentDim` (`"4×32×32"`), `kl` (`true`) |

---

### 3. Curated Academic Themes & Semantic Role Tokens

Switch an entire diagram's visual aesthetic with one click (or a single `updateMeta` patch) because nodes bind to **semantic roles** rather than hardcoded hex codes:

| Theme ID | Display Name | Default Font | Background | Aesthetic Character |
| :--- | :--- | :--- | :--- | :--- |
| `academic-pastel` | Academic Pastel (π0.5 Style) | `mono` | `#FFFFFF` | Signature low-saturation pastel fills (`#A6CDE0`, `#FCE1DF`, `#FFF7C4`, `#D8EAD2`) with crisp thin `#2B2F36` borders. |
| `neurips-clean` | NeurIPS Clean | `sans` | `#FFFFFF` | Crisp conference blue, teal, amber, violet, and cool slate accents paired with clean sans-serif typography. |
| `monochrome-ink` | Monochrome Ink | `mono` | `#FFFFFF` | Print-ready grayscale palette inspired by classic textbooks and technical monographs. |
| `warm-notebook` | Warm Research Notebook | `mono` | `#FCFBF7` | Soft ivory paper background with muted terracotta, sage, slate, and ochre accents for long study sessions. |

**13 Semantic Role Tokens:**
`backbone` · `vision` · `prompt` · `action` · `caption` · `bbox` · `expert` · `surface` · `overlay` · `attention` · `norm` · `accent` · `neutral`

Each role resolves 6 harmonized color tokens (`fill`, `stroke`, `text`, `subtext`, `pillFill`, `pillStroke`), and any node can still define fine-grained local `style` overrides (`fill`, `stroke`, `dashed`, `strokeWidth`, `radius`, `opacity`, `zIndex`, `fontFamily`, `fontSize`, `fontWeight`).

---

### 4. AI / MCP Workflow & Visual Self-Check Loop

MagicTable is designed from the ground up as an **MCP-native** tool so AI coding agents can read your PyTorch/JAX codebase or paper notes, generate a clean `*.mt.json` diagram, visually verify the rendered PNG themselves, and stream live updates straight to your open browser canvas.

```mermaid
flowchart LR
    A["AI Agent (Antigravity / Claude Code / Cursor)"] -->|"1. list_components"| B["MagicTable MCP Server (stdio or /mcp HTTP)"]
    A -->|"2. create_diagram / patch_diagram"| B
    B -->|"3. Writes validated *.mt.json"| C["Local Workspace (*.mt.json)"]
    B -->|"4. render_preview (SVG + MathJax + resvg)"| D["PNG Image + Layout Diagnostics"]
    D -->|"5. Visual self-check loop (fix OVERLAP / LABEL_CLIP)"| A
    C -.->|"6. chokidar + WebSocket /ws live sync"| E["MagicTable Web Studio (Human Polish & Export)"]
```

#### Complete MCP Tool Reference (9 Tools + 1 Guided Prompt)

| Tool / Prompt | Purpose |
| :--- | :--- |
| `list_components` | Returns all 10 primitives, 11 parametric macros (with full parameter schemas), and 4 academic themes. |
| `list_diagrams` | Scans the active workspace (or optional `dir`) and lists all `*.mt.json` diagrams with metadata. |
| `get_diagram` | Reads a `*.mt.json` diagram including manual layout overrides, `inspect` study notes, bounds, and diagnostics. |
| `create_diagram` | Validates and writes a complete v1.0 `DiagramDocument`, runs hybrid layout, and reports diagnostics. |
| `patch_diagram` | Applies surgical incremental ops (`updateMeta`, `upsertStage`, `deleteStage`, `upsertNode`, `updateNode`, `deleteNode`, `upsertEdge`, `updateEdge`, `deleteEdge`, `toggleExpand`, `ungroupMacro`, `clearLayoutOverrides`) while preserving user-pinned positions and `dx/dy` nudges. |
| `toggle_expand` | Expands or collapses a parametric macro node (`nodeId`, optional `collapsed`). |
| `auto_layout` | Clears pinned coordinates, nudges, and manual waypoints (whole diagram or `nodeIds`) and recomputes clean grid alignment. |
| `render_preview` | Headlessly renders PNG via Rust `resvg` (`scale` 1–3, default `1.5`) and returns **both** the base64 `image/png` **and** machine-readable `diagnostics` + `nodeRects` for visual self-checking. |
| `export_diagram` | Exports tight-cropped `.svg` or high-DPI `.png` (`scale` 1–4, `transparent`) directly to disk. |
| `draw_model_architecture` *(Prompt)* | Guided workflow prompt (`targetPath`, `modelSummary`) walking agents through component discovery, semantic staging, `inspect` metadata, and the mandatory `render_preview` loop. |

#### Connect Your AI Agent (MCP Configuration)

**Option A — Standard `stdio` MCP** (Antigravity, Claude Code, Cursor, etc.):

```json
{
  "mcpServers": {
    "magictable": {
      "command": "node",
      "args": [
        "/ABSOLUTE/PATH/TO/MagicTable/packages/server/dist/cli.js",
        "mcp",
        "/ABSOLUTE/PATH/TO/YOUR/PROJECT"
      ]
    }
  }
}
```

**Option B — Streamable HTTP MCP** (built directly into `magictable start`, with instant WebSocket broadcast to the Web Studio):

```json
{
  "mcpServers": {
    "magictable": {
      "url": "http://127.0.0.1:4310/mcp"
    }
  }
}
```

#### Bundled Agent Skill

MagicTable includes a ready-to-use agent skill at [`skills/magictable/SKILL.md`](./skills/magictable/SKILL.md) that encodes best practices for two-level abstraction, semantic role mapping, `anchorTo` / `bundleCount` layout conventions, inline `$LaTeX$` math, and the mandatory `render_preview` visual self-check loop.

---

## Quick Start

### Prerequisites

- **Node.js `>= 20.0.0`** and **npm**

### Install, Build & Launch

```bash
git clone https://github.com/cccPhoenix/MagicTable.git
cd MagicTable
npm install
npm run build
npm start
```

`npm start` launches the MagicTable Studio against `./examples` at `http://127.0.0.1:4310` (if port `4310` is occupied, MagicTable automatically selects the next available port across up to 20 sequential ports).

### Run Tests & Typecheck

```bash
npm test
npm run typecheck --workspace=@magictable/web
```

---

## CLI Commands & API Reference

### CLI Reference

Run via `node packages/server/dist/cli.js <command>` (or `magictable <command>` when linked):

```bash
# Start local Web Studio + REST API + WebSocket (/ws) + Streamable HTTP MCP (/mcp)
magictable start [dir] [--port 4310] [--host 127.0.0.1] [--strict-port]

# Start stdio MCP server for AI coding agents
magictable mcp [dir]

# Export a single diagram to tight-cropped Vector SVG or high-DPI PNG
magictable export <file.mt.json> [--format svg|png] [--scale 2] [--transparent] [--out <path>]

# Batch-render all *.mt.json files in a folder to <dir>/rendered/*.{svg,png}
magictable render-examples [dir]
```

### REST API & WebSocket Endpoints

| Method & Endpoint | Description |
| :--- | :--- |
| `GET /api/health` | Server health check, version, and active `workspaceDir`. |
| `GET /api/catalog` | Returns the full catalog of primitives, parametric macros, and themes. |
| `GET /api/diagrams?dir=...` | Lists all `*.mt.json` files in the workspace (or subdirectory). |
| `GET /api/diagrams/file?path=...&indicators=1\|0` | Reads a diagram and returns `{ path, document, svg, layout }`. |
| `POST / PUT /api/diagrams/file?path=...` | Creates or overwrites a `*.mt.json` file, triggers live sync, and returns rendered SVG + layout. |
| `PATCH /api/diagrams/file?path=...` | Applies typed patch `operations` while preserving pinned/nudged user overrides. |
| `POST /api/diagrams/render` | Stateless live render of a `DiagramDocument` payload to SVG + layout diagnostics. |
| `GET /api/diagrams/export?path=...&format=svg\|png&scale=2&transparent=false` | Exports tight-cropped `.svg` or Retina `.png`. |
| `POST /api/assets?diagramPath=...&filename=...` | Uploads raw image bytes into the diagram's sibling `assets/` directory. |
| `POST /mcp` | Built-in Streamable HTTP MCP transport synced with WebSocket notifications. |
| `WS /ws` | Real-time WebSocket pushing `diagram:changed` events via `chokidar` whenever files change on disk. |

---

## Workspace Architecture & `*.mt.json` Schema

### Monorepo Structure

```text
MagicTable/
├── packages/
│   ├── schema/       # @magictable/schema — Zod v1.0 document types, 4 themes, 11 macros & expansion, surgical patch engine
│   ├── renderer/     # @magictable/renderer — Hybrid grid/anchor layout engine, diagnostics, pure SVG + MathJax + Rust resvg PNG
│   ├── server/       # @magictable/server — CLI, HTTP/REST API, WebSocket file watcher, stdio & Streamable HTTP MCP server
│   └── web/          # @magictable/web — React 19 + Zustand + Tailwind v4 interactive vector canvas studio
├── examples/         # Curated *.mt.json examples (π0.5 VLA, Sparse MoE LLM, ResNet/U-Net, Latent DiT) + assets/
├── skills/magictable # Bundled Agent Skill (SKILL.md) for AI visual self-check workflows
└── docs/assets/      # Hero banner, product tour GIF/MP4, UI screenshots, and rendered example PNGs
```

### Minimal `*.mt.json` Document Snippet

```json
{
  "version": "1.0",
  "meta": {
    "title": "Sparse MoE Transformer LLM",
    "theme": "academic-pastel",
    "direction": "BT",
    "fontFamily": "mono"
  },
  "stages": [
    { "id": "overview", "title": "Transformer Decoder ($32\\times$)", "order": 0, "divider": "none" }
  ],
  "nodes": [
    {
      "id": "transformer_main",
      "stage": "overview",
      "kind": "macro",
      "macroType": "TransformerBlock",
      "label": "Transformer Layer",
      "role": "backbone",
      "collapsed": false,
      "params": { "layers": 32, "attention": "GQA", "norm": "Pre-RMSNorm", "ffn": "MoE", "residual": true },
      "inspect": {
        "tensorShape": "[B, T, 4096]",
        "paramsSummary": "32 layers · 32 Q heads / 8 KV heads",
        "sourceRef": "src/models/moe_llm.py:L45-L112",
        "notes": "Toggle collapsed=true for compact paper overview."
      },
      "layout": { "row": 1, "col": 0 }
    }
  ],
  "edges": []
}
```

---

## License

Released under the [MIT License](./LICENSE) © 2026 MagicTable Contributors.
