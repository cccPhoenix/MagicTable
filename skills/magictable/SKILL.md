---
name: magictable
description: Generate, inspect, and iteratively refine clean academic paper-style ML model architecture diagrams (*.mt.json) using the MagicTable MCP server. Use when the user asks to visualize a PyTorch/JAX model codebase, paper architecture, or training/inference pipeline in MagicTable.
---

# MagicTable Architecture Diagram Skill

Use this workflow whenever generating or updating a clean model architecture diagram via the MagicTable MCP server.

## 1. Understand the Model Before Drawing
- Read the actual model definition (`forward()`, config classes, backbone, encoder/decoder heads, training vs. inference stages) or the user's paper notes.
- Distill the architecture into **two clean levels of abstraction**:
  1. **Top-level stages & main dataflow** (clean enough to understand in 5 seconds, like a top-tier paper figure).
  2. **Inspect metadata & collapsible macro internals** (`tensorShape`, `paramsSummary`, `sourceRef`, `hyperparameters`, `notes`, plus `collapsed: true/false` on standard macros).

## 2. Inspect Available Components First
Always call `list_components` before authoring a diagram from scratch so you use exact macro names, parameter keys, and semantic role tokens.

### Preferred Component Mapping
- **Backbones / LLMs / VLMs / VLAs**: `macro:VLMBackbone`, `macro:TransformerBlock`, `macro:MoELayer`, `macro:ActionExpert`
- **Vision & CNNs**: `macro:ResNetBlock`, `macro:ViTPatchify`, `macro:UNetStage`, `macro:MLPBlock`, `trapezoid` (with `count: 3` for multi-camera encoders)
- **Diffusion & Flow Matching**: `macro:DiTBlock`, `macro:DiffusionFlow`, `macro:VAEEncDec`
- **Tokens, Prompts, Outputs, Masks, Media**: `token_strip`, `pill_stack`, `matrix_grid`, `operator`, `image_strip`, `label`

## 3. Keep Every Diagram Clean & Uncluttered
- **Choose a curated theme** (`academic-pastel` default for clean π0.5-style pastel monospace; `neurips-clean` for cool conference sans; `monochrome-ink` or `warm-notebook`).
- **Use semantic roles** (`backbone`, `vision`, `prompt`, `action`, `caption`, `bbox`, `expert`, `attention`, `norm`, `accent`) instead of inventing random hex colors.
- **Let hybrid layout do the math**:
  - Group phases into `stages` (`pre-training` / `post-training & inference`, `encoder` / `decoder`, etc.) with `"divider": "dashed"`.
  - Use `layout.row` / `layout.col` for flow stacks, and `layout.anchorTo` (`above`, `below`, `left`, `right`, `overlap-right`) for attached annotations, vision encoders, or straddling modules like `ActionExpert`.
  - Use `routing: "vertical"` for straight vertical stems into wide backbones, `bundleCount` + `bundleSpread` for parallel flows (e.g. noise → action), and `detour` for clean orthogonal wrap-around feedback/skip arrows.
  - Inline `$LaTeX$` math (`$x_t$`, `$\mathcal{L}_{\text{flow}}$`, `$\text{Softmax}(QK^T/\sqrt{d})$`) is supported in all labels and edge captions.
- **Never clobber manual user edits**: When updating an existing diagram, use `patch_diagram` so pinned manual coordinates (`layout.pinned`) stay intact.

## 4. Mandatory Visual Self-Check Loop
1. Call `create_diagram` or `patch_diagram`.
2. **Immediately call `render_preview`** on the saved `*.mt.json` path.
3. Inspect BOTH the returned PNG image and `diagnostics` (`OVERLAP`, `LABEL_CLIP`, `DANGLING_EDGE`).
4. If any nodes overlap unintendedly, text feels tight, or arrows jog awkwardly, call `patch_diagram` to fix spacing/widths/ports and re-run `render_preview` until `diagnostics` is empty and the figure looks crisp and balanced.
5. Hand the clean diagram path back to the user so they can view or fine-tune it live in the MagicTable Web editor.
