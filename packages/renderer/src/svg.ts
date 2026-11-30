import { existsSync, readFileSync } from 'node:fs';
import { extname, isAbsolute, resolve } from 'node:path';
import {
  getMacroBadge,
  getMacroDefinition,
  getMacroSummarySubtitle,
  getTheme,
  resolveMacroParams,
  type DiagramDocument,
  type DiagramTheme,
  type MacroNode,
  type RolePalette,
  type SemanticRole,
} from '@magictable/schema';
import {
  layoutDiagram,
  type LaidOutEdge,
  type LaidOutNode,
  type LayoutResult,
  type Rect,
} from './layout.js';
import {
  escapeXml,
  measureRichTextWidth,
  renderRichTextSvg,
} from './math.js';

export interface RenderSvgOptions {
  /** Base directory for resolving relative asset paths (e.g. directory of the *.mt.json file) */
  baseDir?: string;
  /** Override background fill ('transparent' for transparent export) */
  background?: string;
  /** Include interactive data-* attributes for the Web Canvas editor */
  interactive?: boolean;
  /** Show subtle expand/collapse indicator badges on macro nodes */
  showMacroIndicators?: boolean;
}

export interface RenderedSvgResult {
  svg: string;
  layout: LayoutResult;
  width: number;
  height: number;
}

function getRolePalette(
  theme: DiagramTheme,
  role?: SemanticRole,
  fallback: SemanticRole = 'neutral',
): RolePalette {
  return theme.roles[role ?? fallback] ?? theme.roles.neutral;
}

function resolveImageDataUri(src: string | undefined, baseDir?: string): string | null {
  if (!src) return null;
  if (src.startsWith('data:')) return src;
  const fullPath = isAbsolute(src) ? src : resolve(baseDir ?? process.cwd(), src);
  if (!existsSync(fullPath)) return null;
  try {
    const buf = readFileSync(fullPath);
    const ext = extname(fullPath).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.jpg' || ext === '.jpeg'
          ? 'image/jpeg'
          : ext === '.webp'
            ? 'image/webp'
            : ext === '.svg'
              ? 'image/svg+xml'
              : 'application/octet-stream';
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

/**
 * Generates a rounded-corner SVG path for an arbitrary convex polygon (used for soft-corner trapezoids).
 */
function roundedPolygonPath(pts: Array<{ x: number; y: number }>, r = 6): string {
  const n = pts.length;
  const segments: string[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;

    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    const rr = Math.min(r, len1 * 0.25, len2 * 0.25);

    const pStartX = curr.x - (v1x / len1) * rr;
    const pStartY = curr.y - (v1y / len1) * rr;
    const pEndX = curr.x + (v2x / len2) * rr;
    const pEndY = curr.y + (v2y / len2) * rr;

    if (i === 0) {
      segments.push(`M ${pStartX.toFixed(1)} ${pStartY.toFixed(1)}`);
    } else {
      segments.push(`L ${pStartX.toFixed(1)} ${pStartY.toFixed(1)}`);
    }
    segments.push(
      `Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${pEndX.toFixed(1)} ${pEndY.toFixed(1)}`,
    );
  }
  segments.push('Z');
  return segments.join(' ');
}

function renderSingleTrapezoid(
  x: number,
  y: number,
  w: number,
  h: number,
  direction: 'up' | 'down' | 'left' | 'right',
  taper: number,
  fill: string,
  stroke: string,
  strokeWidth: number,
  dashAttr: string,
): string {
  const insetX = (w * (1 - taper)) / 2;
  const insetY = (h * (1 - taper)) / 2;
  let pts: Array<{ x: number; y: number }>;

  switch (direction) {
    case 'up':
      pts = [
        { x: x + insetX, y },
        { x: x + w - insetX, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ];
      break;
    case 'down':
      pts = [
        { x, y },
        { x: x + w, y },
        { x: x + w - insetX, y: y + h },
        { x: x + insetX, y: y + h },
      ];
      break;
    case 'right':
      pts = [
        { x, y },
        { x: x + w, y: y + insetY },
        { x: x + w, y: y + h - insetY },
        { x, y: y + h },
      ];
      break;
    case 'left':
      pts = [
        { x, y: y + insetY },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h - insetY },
      ];
      break;
  }

  const d = roundedPolygonPath(pts, 5);
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"${dashAttr} stroke-linejoin="round"/>`;
}

function renderImagePlaceholder(
  x: number,
  y: number,
  w: number,
  h: number,
  label: string | undefined,
  tint: string | undefined,
  fontFamily: string,
  isMono: boolean,
  stroke: string,
): string {
  const bg = tint ?? '#E6ECF0';
  const accent1 = '#9EB7C7';
  const accent2 = '#6B8596';
  const cx = x + w / 2;
  const cy = y + h / 2;
  // Clean academic geometric camera/scene illustration inside rounded frame
  return `<g>
    <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="7" fill="${bg}" stroke="${stroke}" stroke-width="1.2"/>
    <path d="M ${(x + 6).toFixed(1)} ${(y + h - 8).toFixed(1)} L ${(x + w * 0.34).toFixed(1)} ${(y + h * 0.48).toFixed(1)} L ${(x + w * 0.56).toFixed(1)} ${(y + h * 0.72).toFixed(1)} L ${(x + w * 0.74).toFixed(1)} ${(y + h * 0.52).toFixed(1)} L ${(x + w - 6).toFixed(1)} ${(y + h - 8).toFixed(1)} Z" fill="${accent1}" opacity="0.65"/>
    <circle cx="${(x + w * 0.72).toFixed(1)}" cy="${(y + h * 0.28).toFixed(1)}" r="${Math.min(w, h) * 0.11}" fill="${accent2}" opacity="0.55"/>
    ${label ? renderRichTextSvg(label, { x: cx, y: cy + h * 0.22, fontSize: 9.5, fontFamily, isMono, fill: '#2B343B' }) : ''}
  </g>`;
}

function renderTokenStripVisual(
  rect: Rect,
  opts: {
    rows: number;
    tokenCount: number;
    tokens?: Array<string | number>;
    overlayLabel?: string;
    overlaySubtitle?: string;
    overlayPalette: RolePalette;
    palette: RolePalette;
    splitAt?: number;
    splitStyle?: 'solid' | 'dashed' | 'zigzag';
    strokeWidth: number;
    radius: number;
    dashAttr: string;
    fontFamily: string;
    isMono: boolean;
  },
): string {
  const { x, y, width: w, height: h } = rect;
  const parts: string[] = [];

  // Outer strip container
  parts.push(
    `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${opts.radius}" fill="${opts.palette.fill}" stroke="${opts.palette.stroke}" stroke-width="${opts.strokeWidth}"${opts.dashAttr}/>`,
  );

  // Inner token pills
  const padX = 11;
  const padY = 8;

  if (opts.tokens && opts.tokens.length > 0 && !opts.overlayLabel) {
    const pillH = Math.max(16, h - padY * 2);
    const gap = 6;
    const widths = opts.tokens.map((t) =>
      Math.max(24, measureRichTextWidth(String(t), 10.5, opts.isMono) + 12),
    );
    const totalW = widths.reduce((a, b) => a + b, 0) + (opts.tokens.length - 1) * gap;
    let cx = x + (w - totalW) / 2;
    const py = y + (h - pillH) / 2;

    opts.tokens.forEach((tok, idx) => {
      const pw = widths[idx];
      parts.push(
        `<rect x="${cx.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${pillH.toFixed(1)}" rx="${(pillH / 2).toFixed(1)}" fill="${opts.palette.pillFill}" stroke="${opts.palette.pillStroke}" stroke-width="0.95"/>`,
      );
      parts.push(
        renderRichTextSvg(String(tok), {
          x: cx + pw / 2,
          y: py + pillH / 2,
          fontSize: 10.5,
          fontFamily: opts.fontFamily,
          isMono: opts.isMono,
          fill: opts.palette.text,
        }),
      );
      cx += pw + gap;
    });
  } else {
    const rows = opts.overlayLabel ? 2 : opts.rows;
    const count = opts.tokenCount;
    const gap = 5;
    const pillW = Math.max(12, (w - padX * 2 - (count - 1) * gap) / count);
    const pillH = opts.overlayLabel ? 12 : Math.max(11, (h - padY * 2 - (rows - 1) * 6) / rows);

    for (let r = 0; r < rows; r++) {
      let py: number;
      if (opts.overlayLabel && rows === 2) {
        py = r === 0 ? y + 7 : y + h - 7 - pillH;
      } else {
        const totalH = rows * pillH + (rows - 1) * 6;
        py = y + (h - totalH) / 2 + r * (pillH + 6);
      }
      for (let c = 0; c < count; c++) {
        const px = x + padX + c * (pillW + gap);
        parts.push(
          `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH.toFixed(1)}" rx="${Math.min(6, pillH / 2).toFixed(1)}" fill="${opts.palette.pillFill}" stroke="${opts.palette.pillStroke}" stroke-width="0.9"/>`,
        );
      }
    }
  }

  // Optional internal split line (e.g. VLA prefix vs action split)
  if (opts.splitAt && opts.splitAt > 0.08 && opts.splitAt < 0.92) {
    const sx = x + w * opts.splitAt;
    if (opts.splitStyle === 'zigzag') {
      const steps = 10;
      const stepH = h / steps;
      const zPts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const zx = sx + (i % 2 === 0 ? -2.2 : 2.2);
        const zy = y + i * stepH;
        zPts.push(`${i === 0 ? 'M' : 'L'} ${zx.toFixed(1)} ${zy.toFixed(1)}`);
      }
      parts.push(
        `<path d="${zPts.join(' ')}" fill="none" stroke="${opts.palette.stroke}" stroke-width="1.15" opacity="0.8"/>`,
      );
    } else {
      const sDash = opts.splitStyle === 'dashed' ? ' stroke-dasharray="4 3"' : '';
      parts.push(
        `<line x1="${sx.toFixed(1)}" y1="${y.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${(y + h).toFixed(1)}" stroke="${opts.palette.stroke}" stroke-width="1.25"${sDash}/>`,
      );
    }
  }

  // Optional crisp white overlay banner straddling center (signature π0.5 VLM/VLA look!)
  if (opts.overlayLabel) {
    const bannerH = opts.overlaySubtitle ? 44 : 32;
    const overhang = 7;
    const bx = x - overhang;
    const bw = w + overhang * 2;
    const by = y + (h - bannerH) / 2;

    parts.push(
      `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bannerH.toFixed(1)}" rx="7" fill="${opts.overlayPalette.fill}" stroke="${opts.overlayPalette.stroke}" stroke-width="${opts.strokeWidth}"/>`,
    );

    if (opts.splitAt && opts.splitAt > 0.08 && opts.splitAt < 0.92) {
      const sx = x + w * opts.splitAt;
      parts.push(
        `<line x1="${sx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${(by + bannerH).toFixed(1)}" stroke="${opts.overlayPalette.stroke}" stroke-width="0.9" stroke-dasharray="3 2.5" opacity="0.55"/>`,
      );
    }

    if (opts.overlaySubtitle) {
      parts.push(
        renderRichTextSvg(opts.overlayLabel, {
          x: x + w / 2,
          y: by + bannerH * 0.36,
          fontSize: 12.5,
          fontFamily: opts.fontFamily,
          isMono: opts.isMono,
          fill: opts.overlayPalette.text,
          fontWeight: 500,
        }),
      );
      parts.push(
        renderRichTextSvg(opts.overlaySubtitle, {
          x: x + w / 2,
          y: by + bannerH * 0.72,
          fontSize: 10.5,
          fontFamily: opts.fontFamily,
          isMono: opts.isMono,
          fill: opts.overlayPalette.subtext,
        }),
      );
    } else {
      parts.push(
        renderRichTextSvg(opts.overlayLabel, {
          x: x + w / 2,
          y: by + bannerH / 2,
          fontSize: 12.5,
          fontFamily: opts.fontFamily,
          isMono: opts.isMono,
          fill: opts.overlayPalette.text,
          fontWeight: 500,
        }),
      );
    }
  }

  return parts.join('');
}

function renderActionExpertCollapsed(
  node: MacroNode,
  rect: Rect,
  theme: DiagramTheme,
  fontFamily: string,
  isMono: boolean,
): string {
  const { x, y, width: w, height: h } = rect;
  const p = resolveMacroParams(node);
  const tokenCount = typeof p.tokenCount === 'number' ? p.tokenCount : 4;
  const paramsLabel = typeof p.paramsLabel === 'string' ? p.paramsLabel : '300M';
  const surfacePal = theme.roles.surface;
  const expertPal = getRolePalette(theme, node.role, 'expert');
  const overlayPal = theme.roles.overlay;
  const sw = node.style?.strokeWidth ?? theme.strokeWidth;

  const parts: string[] = [];

  // 1. Warm cream outer rounded container
  parts.push(
    `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="9" fill="${surfacePal.fill}" stroke="${surfacePal.stroke}" stroke-width="${sw}"/>`,
  );

  // 2. Inner sage green token box
  const insetX = 11;
  const insetY = 18;
  const gx = x + insetX;
  const gy = y + insetY;
  const gw = w - insetX * 2;
  const gh = h - insetY * 2;
  parts.push(
    `<rect x="${gx.toFixed(1)}" y="${gy.toFixed(1)}" width="${gw.toFixed(1)}" height="${gh.toFixed(1)}" rx="6" fill="${expertPal.fill}" stroke="${expertPal.stroke}" stroke-width="${sw}"/>`,
  );

  // 3. Top and bottom rows of vertical token pills inside sage box
  const pGap = 6;
  const pPadX = 8;
  const pw = Math.max(10, (gw - pPadX * 2 - (tokenCount - 1) * pGap) / tokenCount);
  const ph = 14;
  for (const py of [gy + 5, gy + gh - 5 - ph]) {
    for (let i = 0; i < tokenCount; i++) {
      const px = gx + pPadX + i * (pw + pGap);
      parts.push(
        `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="4" fill="${expertPal.pillFill}" stroke="${expertPal.pillStroke}" stroke-width="0.9"/>`,
      );
    }
  }

  // 4. Crisp white center banner overhanging slightly left/right
  const bannerH = 40;
  const overhang = 5;
  const bx = x - overhang;
  const bw = w + overhang * 2;
  const by = y + (h - bannerH) / 2;
  parts.push(
    `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bannerH.toFixed(1)}" rx="6" fill="${overlayPal.fill}" stroke="${overlayPal.stroke}" stroke-width="${sw}"/>`,
  );
  parts.push(
    renderRichTextSvg(node.label ?? 'action expert', {
      x: x + w / 2,
      y: by + bannerH * 0.36,
      fontSize: 11.5,
      fontFamily,
      isMono,
      fill: overlayPal.text,
      fontWeight: 500,
    }),
  );
  parts.push(
    renderRichTextSvg(node.subtitle ?? `(${paramsLabel})`, {
      x: x + w / 2,
      y: by + bannerH * 0.72,
      fontSize: 10.5,
      fontFamily,
      isMono,
      fill: overlayPal.subtext,
    }),
  );

  return parts.join('');
}

function renderNodeSvg(
  item: LaidOutNode,
  theme: DiagramTheme,
  opts: RenderSvgOptions,
  defs: string[],
): string {
  const { node, rect } = item;
  const { x, y, width: w, height: h } = rect;
  const defaultFontKind = node.style?.fontFamily ?? theme.defaultFont;
  const isMono = defaultFontKind === 'mono';
  const fontFamily = isMono ? theme.fontMono : theme.fontSans;
  const sw = node.style?.strokeWidth ?? theme.strokeWidth;
  const radius = node.style?.radius ?? theme.radius;
  const dashAttr = node.style?.dashed
    ? ` stroke-dasharray="${node.style.dashArray ?? '5 3.5'}"`
    : '';
  const opacityAttr =
    node.style?.opacity !== undefined ? ` opacity="${node.style.opacity}"` : '';

  const dataAttrs = opts.interactive
    ? ` data-mt-node-id="${escapeXml(item.id)}" data-mt-kind="${node.kind}"${item.fromMacroId ? ` data-mt-macro-id="${escapeXml(item.fromMacroId)}"` : ''}${item.isExpandedMacroWrapper ? ' data-mt-macro-expanded="true"' : ''}`
    : '';

  const inner: string[] = [];

  switch (node.kind) {
    case 'block': {
      const pal = getRolePalette(theme, node.role, 'backbone');
      const fill = node.style?.fill ?? pal.fill;
      const stroke = node.style?.stroke ?? pal.stroke;
      const textColor = node.style?.textColor ?? pal.text;
      const subColor = node.style?.subtextColor ?? pal.subtext;

      // Optional layered card stack (e.g. N× Transformer/ResNet block)
      const depth = node.stackDepth ?? 1;
      for (let d = depth - 1; d >= 1; d--) {
        const off = d * 4;
        inner.push(
          `<rect x="${(x + off).toFixed(1)}" y="${(y - off).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${(0.85 - d * 0.12).toFixed(2)}"/>`,
        );
      }

      inner.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dashAttr}/>`,
      );

      const fs = node.style?.fontSize ?? 12.5;
      const cx = x + w / 2;
      if (node.label && node.subtitle) {
        inner.push(
          renderRichTextSvg(node.label, {
            x: cx,
            y: y + h * 0.37,
            fontSize: fs,
            fontFamily,
            isMono,
            fill: textColor,
            fontWeight: node.style?.fontWeight ?? 500,
          }),
        );
        inner.push(
          renderRichTextSvg(node.subtitle, {
            x: cx,
            y: y + h * 0.72,
            fontSize: Math.max(9.5, fs - 2),
            fontFamily,
            isMono,
            fill: subColor,
          }),
        );
      } else if (node.label) {
        inner.push(
          renderRichTextSvg(node.label, {
            x: cx,
            y: y + h / 2,
            fontSize: fs,
            fontFamily,
            isMono,
            fill: textColor,
            fontWeight: node.style?.fontWeight ?? 500,
          }),
        );
      }

      if (node.badge) {
        const bw = Math.max(24, measureRichTextWidth(node.badge, 9.5, isMono) + 12);
        const bh = 16;
        const bx = x + w - bw - 5;
        const by = y - bh / 2;
        inner.push(
          `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="8" fill="${theme.roles.overlay.fill}" stroke="${stroke}" stroke-width="1"/>`,
        );
        inner.push(
          renderRichTextSvg(node.badge, {
            x: bx + bw / 2,
            y: by + bh / 2,
            fontSize: 9.5,
            fontFamily,
            isMono,
            fill: textColor,
            fontWeight: 600,
          }),
        );
      }
      break;
    }

    case 'trapezoid': {
      const pal = getRolePalette(theme, node.role, 'vision');
      const fill = node.style?.fill ?? pal.fill;
      const stroke = node.style?.stroke ?? pal.stroke;
      const textColor = node.style?.textColor ?? pal.text;
      const count = node.count ?? 1;
      const gap = node.itemGap ?? 10;
      const eachW = (w - (count - 1) * gap) / count;

      for (let i = 0; i < count; i++) {
        const tx = x + i * (eachW + gap);
        inner.push(
          renderSingleTrapezoid(
            tx,
            y,
            eachW,
            h,
            node.direction ?? 'up',
            node.taperRatio ?? 0.66,
            fill,
            stroke,
            sw,
            dashAttr,
          ),
        );
      }

      if (node.label) {
        inner.push(
          renderRichTextSvg(node.label, {
            x: x + w / 2,
            y: node.subtitle ? y + h * 0.4 : y + h * 0.54,
            fontSize: node.style?.fontSize ?? 11.5,
            fontFamily,
            isMono,
            fill: textColor,
            fontWeight: 500,
          }),
        );
      }
      if (node.subtitle) {
        inner.push(
          renderRichTextSvg(node.subtitle, {
            x: x + w / 2,
            y: y + h * 0.74,
            fontSize: 9.5,
            fontFamily,
            isMono,
            fill: pal.subtext,
          }),
        );
      }
      break;
    }

    case 'token_strip': {
      const pal = getRolePalette(theme, node.role, 'backbone');
      const customPal: RolePalette = {
        ...pal,
        fill: node.style?.fill ?? pal.fill,
        stroke: node.style?.stroke ?? pal.stroke,
        text: node.style?.textColor ?? pal.text,
        pillFill: node.style?.pillFill ?? pal.pillFill,
        pillStroke: node.style?.pillStroke ?? pal.pillStroke,
      };
      const overlayPal = getRolePalette(theme, node.overlayRole, 'overlay');
      inner.push(
        renderTokenStripVisual(rect, {
          rows: node.rows ?? 2,
          tokenCount: node.tokenCount ?? 12,
          tokens: node.tokens,
          overlayLabel: node.overlayLabel,
          overlaySubtitle: node.overlaySubtitle,
          overlayPalette: overlayPal,
          palette: customPal,
          splitAt: node.splitAt,
          splitStyle: node.splitStyle,
          strokeWidth: sw,
          radius,
          dashAttr,
          fontFamily,
          isMono,
        }),
      );
      break;
    }

    case 'pill_stack': {
      const rowH = node.rowHeight ?? 26;
      const rowGap = node.rowGap ?? 6;
      const sidePos = node.sideLabelPosition ?? 'left';

      let maxSideW = 0;
      if (sidePos !== 'none') {
        for (const it of node.items) {
          if (it.sideLabel) {
            maxSideW = Math.max(maxSideW, measureRichTextWidth(it.sideLabel, 12, isMono));
          }
        }
      }
      const sideAreaW =
        sidePos === 'none' || maxSideW === 0
          ? 0
          : (node.sideLabelWidth ?? Math.ceil(maxSideW + 14));
      const pillAreaW = w - sideAreaW;
      const pillX = sidePos === 'left' ? x + sideAreaW : x;

      node.items.forEach((it, idx) => {
        const ry = y + idx * (rowH + rowGap);
        const pal = getRolePalette(theme, it.role ?? node.role, 'neutral');
        const fill = it.fill ?? pal.fill;
        const stroke = pal.stroke;
        const itDash = it.dashed ? ' stroke-dasharray="4 3"' : '';

        // Optional external side label
        if (it.sideLabel && sidePos !== 'none') {
          const lx = sidePos === 'left' ? pillX - 10 : pillX + pillAreaW + 10;
          inner.push(
            renderRichTextSvg(it.sideLabel, {
              x: lx,
              y: ry + rowH / 2,
              fontSize: 12,
              fontFamily,
              isMono,
              fill: theme.ink,
              align: sidePos === 'left' ? 'right' : 'left',
            }),
          );
        }

        // Pill rectangle
        inner.push(
          `<rect x="${pillX.toFixed(1)}" y="${ry.toFixed(1)}" width="${pillAreaW.toFixed(1)}" height="${rowH.toFixed(1)}" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${itDash}/>`,
        );

        // Either numeric/token pills inside, or centered label
        if (it.tokens && it.tokens.length > 0) {
          const tGap = 5;
          const tH = Math.max(16, rowH - 8);
          const widths = it.tokens.map((t) =>
            Math.max(24, measureRichTextWidth(String(t), 10, isMono) + 10),
          );
          const totalTW = widths.reduce((a, b) => a + b, 0) + (it.tokens.length - 1) * tGap;
          let cx = pillX + (pillAreaW - totalTW) / 2;
          const ty = ry + (rowH - tH) / 2;
          const tFill = it.pillFill ?? pal.pillFill;

          it.tokens.forEach((tok, ti) => {
            const tw = widths[ti];
            inner.push(
              `<rect x="${cx.toFixed(1)}" y="${ty.toFixed(1)}" width="${tw.toFixed(1)}" height="${tH.toFixed(1)}" rx="${(tH / 2).toFixed(1)}" fill="${tFill}" stroke="${pal.pillStroke}" stroke-width="0.9"/>`,
            );
            inner.push(
              renderRichTextSvg(String(tok), {
                x: cx + tw / 2,
                y: ty + tH / 2,
                fontSize: 10,
                fontFamily,
                isMono,
                fill: it.textColor ?? pal.text,
              }),
            );
            cx += tw + tGap;
          });
        } else if (it.label) {
          inner.push(
            renderRichTextSvg(it.label, {
              x: pillX + pillAreaW / 2,
              y: ry + rowH / 2,
              fontSize: 11.5,
              fontFamily,
              isMono,
              fill: it.textColor ?? pal.text,
            }),
          );
        }
      });
      break;
    }

    case 'matrix_grid': {
      const pal = getRolePalette(theme, node.role, 'backbone');
      const cell = node.cellSize ?? (node.matrixType === 'table' ? 28 : 18);
      const rowLabelW =
        node.rowLabels && node.rowLabels.length > 0
          ? Math.max(...node.rowLabels.map((l) => measureRichTextWidth(l, 10, isMono))) + 10
          : 0;
      const colLabelH = node.colLabels && node.colLabels.length > 0 ? 18 : 0;
      const gridW = node.cols * cell;
      const gridH = node.rows * cell;
      const gx = x + (w - (gridW + rowLabelW)) / 2 + rowLabelW;
      const gy = y + 8 + colLabelH;

      // Subtle card background
      inner.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${radius}" fill="${theme.roles.overlay.fill}" stroke="${pal.stroke}" stroke-width="${sw}"${dashAttr}/>`,
      );

      // Column headers
      if (node.colLabels) {
        node.colLabels.slice(0, node.cols).forEach((cl, c) => {
          inner.push(
            renderRichTextSvg(cl, {
              x: gx + c * cell + cell / 2,
              y: gy - 8,
              fontSize: 9.5,
              fontFamily,
              isMono,
              fill: theme.mutedInk,
            }),
          );
        });
      }

      // Row headers
      if (node.rowLabels) {
        node.rowLabels.slice(0, node.rows).forEach((rl, r) => {
          inner.push(
            renderRichTextSvg(rl, {
              x: gx - 6,
              y: gy + r * cell + cell / 2,
              fontSize: 9.5,
              fontFamily,
              isMono,
              fill: theme.mutedInk,
              align: 'right',
            }),
          );
        });
      }

      // Matrix cells
      const blockSize = node.blockSize ?? 2;
      for (let r = 0; r < node.rows; r++) {
        for (let c = 0; c < node.cols; c++) {
          let active = false;
          let cellText = '';

          if (node.cells && node.cells[r] && node.cells[r][c] !== undefined) {
            const val = node.cells[r][c];
            if (typeof val === 'boolean') active = val;
            else if (typeof val === 'number') {
              active = val > 0;
              if (node.matrixType === 'table') cellText = String(val);
            } else {
              active = val.length > 0;
              cellText = val;
            }
          } else {
            switch (node.matrixType) {
              case 'causal':
                active = c <= r;
                break;
              case 'bidirectional':
                active = true;
                break;
              case 'diagonal':
                active = r === c;
                break;
              case 'block_causal':
                active = Math.floor(c / blockSize) <= Math.floor(r / blockSize);
                break;
              default:
                active = false;
            }
          }

          const cx = gx + c * cell;
          const cy = gy + r * cell;
          const cFill = active ? pal.fill : '#F6F7F9';
          inner.push(
            `<rect x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" fill="${cFill}" stroke="${pal.pillStroke}" stroke-width="0.75"/>`,
          );
          if (cellText) {
            inner.push(
              renderRichTextSvg(cellText, {
                x: cx + cell / 2,
                y: cy + cell / 2,
                fontSize: 9.5,
                fontFamily,
                isMono,
                fill: pal.text,
              }),
            );
          }
        }
      }

      // Outer crisp border around matrix
      inner.push(
        `<rect x="${gx.toFixed(1)}" y="${gy.toFixed(1)}" width="${gridW.toFixed(1)}" height="${gridH.toFixed(1)}" fill="none" stroke="${pal.stroke}" stroke-width="1.1"/>`,
      );

      if (node.label) {
        inner.push(
          renderRichTextSvg(node.label, {
            x: x + w / 2,
            y: gy + gridH + 14,
            fontSize: 10.5,
            fontFamily,
            isMono,
            fill: theme.ink,
          }),
        );
      }
      break;
    }

    case 'operator': {
      const pal = getRolePalette(theme, node.role, 'overlay');
      const fill = node.style?.fill ?? pal.fill;
      const stroke = node.style?.stroke ?? pal.stroke;
      if (node.shape === 'circle' && node.symbol.length <= 2) {
        const r = Math.min(w, h) / 2;
        inner.push(
          `<circle cx="${(x + w / 2).toFixed(1)}" cy="${(y + h / 2).toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`,
        );
      } else {
        inner.push(
          `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`,
        );
      }
      inner.push(
        renderRichTextSvg(node.symbol, {
          x: x + w / 2,
          y: y + h / 2,
          fontSize: node.symbol.length <= 2 ? 14 : 11,
          fontFamily,
          isMono,
          fill: node.style?.textColor ?? pal.text,
          fontWeight: 600,
        }),
      );
      break;
    }

    case 'image': {
      const capH = node.caption || node.label ? 22 : 0;
      const imgH = h - capH;
      const uri = resolveImageDataUri(node.src, opts.baseDir);
      if (uri) {
        const clipId = `clip_${item.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        defs.push(
          `<clipPath id="${clipId}"><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${imgH.toFixed(1)}" rx="7"/></clipPath>`,
        );
        inner.push(
          `<image href="${uri}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${imgH.toFixed(1)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`,
        );
        inner.push(
          `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${imgH.toFixed(1)}" rx="7" fill="none" stroke="${theme.ink}" stroke-width="${sw}"/>`,
        );
      } else {
        inner.push(
          renderImagePlaceholder(
            x,
            y,
            w,
            imgH,
            node.fallbackLabel ?? node.label,
            undefined,
            fontFamily,
            isMono,
            theme.ink,
          ),
        );
      }

      const cap = node.caption ?? node.label;
      if (cap) {
        inner.push(
          renderRichTextSvg(cap, {
            x: x + w / 2,
            y: y + imgH + 13,
            fontSize: 11.5,
            fontFamily,
            isMono,
            fill: theme.ink,
          }),
        );
      }
      break;
    }

    case 'image_strip': {
      const iw = node.itemWidth ?? 70;
      const ih = node.itemHeight ?? 52;
      const gap = node.gap ?? 10;
      const totalStripW = node.images.length * iw + (node.images.length - 1) * gap;
      const startX = x + (w - totalStripW) / 2;

      node.images.forEach((img, idx) => {
        const ix = startX + idx * (iw + gap);
        const uri = resolveImageDataUri(img.src, opts.baseDir);
        if (uri) {
          const clipId = `clip_${item.id.replace(/[^a-zA-Z0-9_-]/g, '_')}_${idx}`;
          defs.push(
            `<clipPath id="${clipId}"><rect x="${ix.toFixed(1)}" y="${y.toFixed(1)}" width="${iw.toFixed(1)}" height="${ih.toFixed(1)}" rx="7"/></clipPath>`,
          );
          inner.push(
            `<image href="${uri}" x="${ix.toFixed(1)}" y="${y.toFixed(1)}" width="${iw.toFixed(1)}" height="${ih.toFixed(1)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})"/>`,
          );
          inner.push(
            `<rect x="${ix.toFixed(1)}" y="${y.toFixed(1)}" width="${iw.toFixed(1)}" height="${ih.toFixed(1)}" rx="7" fill="none" stroke="${theme.ink}" stroke-width="${sw}"/>`,
          );
        } else {
          inner.push(
            renderImagePlaceholder(
              ix,
              y,
              iw,
              ih,
              img.fallbackLabel ?? img.caption,
              img.tint,
              fontFamily,
              isMono,
              theme.ink,
            ),
          );
        }
      });

      const cap = node.caption ?? node.label;
      if (cap) {
        const lines = cap.split('\n');
        lines.forEach((line, li) => {
          inner.push(
            renderRichTextSvg(line, {
              x: x + w / 2,
              y: y + ih + 16 + li * 16,
              fontSize: 12,
              fontFamily,
              isMono,
              fill: theme.ink,
            }),
          );
        });
      }
      break;
    }

    case 'group': {
      const pal = getRolePalette(theme, node.role, 'surface');
      const fill = node.style?.fill ?? pal.fill;
      const stroke = node.style?.stroke ?? theme.groupStroke;
      const gDash =
        node.style?.dashed !== undefined
          ? node.style.dashed
            ? ` stroke-dasharray="${node.style.dashArray ?? '5 4'}"`
            : ''
          : node.dashed
            ? ' stroke-dasharray="5 4"'
            : '';

      inner.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${radius + 2}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${gDash}/>`,
      );

      if (node.label) {
        const lx =
          node.labelPosition === 'top-left' ? x + 14 : x + w / 2;
        const ly =
          node.labelPosition === 'bottom-center' ? y + h - 14 : y + 16;
        inner.push(
          renderRichTextSvg(node.label, {
            x: lx,
            y: ly,
            fontSize: 11.5,
            fontFamily,
            isMono,
            fill: node.style?.textColor ?? theme.ink,
            fontWeight: 600,
            align: node.labelPosition === 'top-left' ? 'left' : 'center',
          }),
        );
      }

      if (item.isExpandedMacroWrapper && opts.showMacroIndicators) {
        inner.push(
          `<g class="mt-macro-toggle" data-mt-toggle-macro="${escapeXml(item.id)}">
            <rect x="${(x + w - 22).toFixed(1)}" y="${(y + 6).toFixed(1)}" width="16" height="16" rx="4" fill="#FFFFFF" stroke="${stroke}" stroke-width="0.9"/>
            <line x1="${(x + w - 18).toFixed(1)}" y1="${(y + 14).toFixed(1)}" x2="${(x + w - 10).toFixed(1)}" y2="${(y + 14).toFixed(1)}" stroke="${theme.ink}" stroke-width="1.3"/>
          </g>`,
        );
      }
      break;
    }

    case 'label': {
      const fs = node.style?.fontSize ?? 12.5;
      const lines = (node.label ?? '').split('\n');
      const align = node.align ?? 'center';
      const lx = align === 'left' ? x + 4 : align === 'right' ? x + w - 4 : x + w / 2;
      lines.forEach((line, li) => {
        inner.push(
          renderRichTextSvg(line, {
            x: lx,
            y: y + fs * 0.8 + li * (fs * 1.4),
            fontSize: fs,
            fontFamily,
            isMono,
            fill: node.style?.textColor ?? theme.ink,
            fontWeight: node.style?.fontWeight ?? 400,
            align,
          }),
        );
      });
      if (node.subtitle) {
        inner.push(
          renderRichTextSvg(node.subtitle, {
            x: lx,
            y: y + lines.length * (fs * 1.4) + 10,
            fontSize: Math.max(10, fs - 2),
            fontFamily,
            isMono,
            fill: theme.mutedInk,
            align,
          }),
        );
      }
      break;
    }

    case 'macro': {
      const def = getMacroDefinition(node.macroType);
      const p = resolveMacroParams(node);
      if (node.macroType === 'VLMBackbone') {
        const pal = getRolePalette(theme, node.role, def.defaultRole);
        const splitAt = typeof p.splitAt === 'number' ? p.splitAt : 0;
        const splitStyle =
          p.splitStyle === 'dashed' || p.splitStyle === 'solid' || p.splitStyle === 'zigzag'
            ? p.splitStyle
            : 'zigzag';
        inner.push(
          renderTokenStripVisual(rect, {
            rows: typeof p.tokenRows === 'number' ? p.tokenRows : 2,
            tokenCount: typeof p.tokenCount === 'number' ? p.tokenCount : 14,
            overlayLabel: node.label ?? def.displayName,
            overlaySubtitle: node.subtitle,
            overlayPalette: theme.roles.overlay,
            palette: {
              ...pal,
              fill: node.style?.fill ?? pal.fill,
              stroke: node.style?.stroke ?? pal.stroke,
            },
            splitAt: splitAt > 0 ? splitAt : undefined,
            splitStyle,
            strokeWidth: sw,
            radius,
            dashAttr,
            fontFamily,
            isMono,
          }),
        );
      } else if (node.macroType === 'ActionExpert') {
        inner.push(renderActionExpertCollapsed(node, rect, theme, fontFamily, isMono));
      } else {
        // Generic collapsed parametric macro card with subtle stack effect + param summary + expand pill
        const pal = getRolePalette(theme, node.role, def.defaultRole);
        const fill = node.style?.fill ?? pal.fill;
        const stroke = node.style?.stroke ?? pal.stroke;
        const badge = getMacroBadge(node);
        const hasStack =
          badge && (badge.endsWith('×') || node.macroType === 'MoELayer');

        if (hasStack) {
          inner.push(
            `<rect x="${(x + 4).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="0.72"/>`,
          );
        }

        inner.push(
          `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dashAttr}/>`,
        );

        inner.push(
          renderRichTextSvg(node.label ?? def.displayName, {
            x: x + w / 2,
            y: y + h * 0.37,
            fontSize: 12.5,
            fontFamily,
            isMono,
            fill: node.style?.textColor ?? pal.text,
            fontWeight: 600,
          }),
        );
        inner.push(
          renderRichTextSvg(getMacroSummarySubtitle(node), {
            x: x + w / 2,
            y: y + h * 0.72,
            fontSize: 10,
            fontFamily,
            isMono,
            fill: pal.subtext,
          }),
        );

        if (badge) {
          const bw = Math.max(26, measureRichTextWidth(badge, 9.5, isMono) + 12);
          const bh = 16;
          const bx = x + w - bw - 6;
          const by = y - bh / 2;
          inner.push(
            `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="8" fill="${theme.roles.overlay.fill}" stroke="${stroke}" stroke-width="1"/>`,
          );
          inner.push(
            renderRichTextSvg(badge, {
              x: bx + bw / 2,
              y: by + bh / 2,
              fontSize: 9.5,
              fontFamily,
              isMono,
              fill: pal.text,
              fontWeight: 600,
            }),
          );
        }

        if (opts.showMacroIndicators) {
          inner.push(
            `<g class="mt-macro-toggle" data-mt-toggle-macro="${escapeXml(item.id)}">
              <rect x="${(x + 6).toFixed(1)}" y="${(y + 6).toFixed(1)}" width="14" height="14" rx="3.5" fill="#FFFFFF" stroke="${stroke}" stroke-width="0.9" opacity="0.9"/>
              <line x1="${(x + 9.5).toFixed(1)}" y1="${(y + 13).toFixed(1)}" x2="${(x + 16.5).toFixed(1)}" y2="${(y + 13).toFixed(1)}" stroke="${theme.ink}" stroke-width="1.2"/>
              <line x1="${(x + 13).toFixed(1)}" y1="${(y + 9.5).toFixed(1)}" x2="${(x + 13).toFixed(1)}" y2="${(y + 16.5).toFixed(1)}" stroke="${theme.ink}" stroke-width="1.2"/>
            </g>`,
          );
        }
      }
      break;
    }
  }

  return `<g${dataAttrs}${opacityAttr}>${inner.join('')}</g>`;
}

function renderEdgeSvg(
  item: LaidOutEdge,
  theme: DiagramTheme,
  markerIds: Map<string, { endId: string; startId: string }>,
  opts: RenderSvgOptions,
  isMono: boolean,
): string {
  const { edge } = item;
  const color = edge.color ?? theme.edgeStroke;
  const sw = edge.strokeWidth ?? 1.25;
  const dashAttr =
    edge.style === 'dashed'
      ? ' stroke-dasharray="5 3.5"'
      : edge.style === 'dotted'
        ? ' stroke-dasharray="2 3"'
        : '';

  let markerInfo = markerIds.get(color);
  if (!markerInfo) {
    const safe = color.replace(/[^a-zA-Z0-9]/g, '');
    markerInfo = {
      endId: `mt-arrow-end-${safe}`,
      startId: `mt-arrow-start-${safe}`,
    };
    markerIds.set(color, markerInfo);
  }

  const markerEnd =
    edge.arrow === 'end' || edge.arrow === 'both'
      ? ` marker-end="url(#${markerInfo.endId})"`
      : '';
  const markerStart =
    edge.arrow === 'start' || edge.arrow === 'both'
      ? ` marker-start="url(#${markerInfo.startId})"`
      : '';

  const dataAttrs = opts.interactive
    ? ` data-mt-edge-id="${escapeXml(item.id)}"`
    : '';

  const parts: string[] = [];
  for (const d of item.paths) {
    parts.push(
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}"${dashAttr} stroke-linecap="round" stroke-linejoin="round"${markerStart}${markerEnd}/>`,
    );
  }

  if (edge.label && item.labelPoint) {
    const fontFamily = isMono ? theme.fontMono : theme.fontSans;
    const lw = measureRichTextWidth(edge.label, 10.5, isMono) + 10;
    const lh = 17;
    const bg = opts.background === 'transparent' ? '#FFFFFF' : (opts.background ?? theme.background);
    parts.push(
      `<rect x="${(item.labelPoint.x - lw / 2).toFixed(1)}" y="${(item.labelPoint.y - lh / 2).toFixed(1)}" width="${lw.toFixed(1)}" height="${lh.toFixed(1)}" rx="4" fill="${bg}" opacity="0.92"/>`,
    );
    parts.push(
      renderRichTextSvg(edge.label, {
        x: item.labelPoint.x,
        y: item.labelPoint.y,
        fontSize: 10.5,
        fontFamily,
        isMono,
        fill: theme.ink,
      }),
    );
  }

  return `<g${dataAttrs}>${parts.join('')}</g>`;
}

/**
 * Deterministically renders a DiagramDocument into a clean, self-contained pure SVG string.
 * Shared identically between the Web Canvas editor and Node MCP Server.
 */
export function renderDiagramToSvg(
  doc: DiagramDocument,
  opts: RenderSvgOptions = {},
): RenderedSvgResult {
  const layout = layoutDiagram(doc);
  const theme = getTheme(doc.meta.theme);
  const isMono = (doc.meta.fontFamily ?? theme.defaultFont) === 'mono';
  const fontFamily = isMono ? theme.fontMono : theme.fontSans;
  const bg = opts.background ?? doc.meta.background ?? theme.background;

  const defs: string[] = [];
  const markerIds = new Map<string, { endId: string; startId: string }>();

  // Render stages (headers + bold vertical dashed dividers)
  const stageParts: string[] = [];
  for (const st of layout.stages) {
    if (st.dividerLine) {
      const dl = st.dividerLine;
      const dAttr = dl.style === 'dashed' ? ' stroke-dasharray="7 6"' : '';
      stageParts.push(
        `<line x1="${dl.x1.toFixed(1)}" y1="${dl.y1.toFixed(1)}" x2="${dl.x2.toFixed(1)}" y2="${dl.y2.toFixed(1)}" stroke="${theme.dividerStroke}" stroke-width="2.2"${dAttr} stroke-linecap="round"/>`,
      );
    }
    if (st.titlePoint && st.stage.title) {
      stageParts.push(
        renderRichTextSvg(st.stage.title, {
          x: st.titlePoint.x,
          y: st.titlePoint.y,
          fontSize: 14.5,
          fontFamily,
          isMono,
          fill: theme.ink,
          fontWeight: 500,
        }),
      );
    }
  }

  // Interleave nodes and edges cleanly by zIndex
  type RenderEntry =
    | { kind: 'node'; z: number; item: LaidOutNode }
    | { kind: 'edge'; z: number; item: LaidOutEdge };

  const entries: RenderEntry[] = [
    ...layout.nodes.map((item) => ({ kind: 'node' as const, z: item.zIndex, item })),
    ...layout.edges.map((item) => ({ kind: 'edge' as const, z: item.zIndex, item })),
  ];
  entries.sort((a, b) => a.z - b.z);

  const bodyParts: string[] = [];
  for (const entry of entries) {
    if (entry.kind === 'node') {
      bodyParts.push(renderNodeSvg(entry.item, theme, opts, defs));
    } else {
      bodyParts.push(renderEdgeSvg(entry.item, theme, markerIds, opts, isMono));
    }
  }

  // Emit sharp academic arrow markers for each edge stroke color
  for (const [color, ids] of markerIds.entries()) {
    defs.push(
      `<marker id="${ids.endId}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto">
        <path d="M 1 1.8 L 8.8 5 L 1 8.2 z" fill="${color}"/>
      </marker>`,
    );
    defs.push(
      `<marker id="${ids.startId}" viewBox="0 0 10 10" refX="1.5" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto">
        <path d="M 9 1.8 L 1.2 5 L 9 8.2 z" fill="${color}"/>
      </marker>`,
    );
  }

  const bgRect =
    bg === 'transparent'
      ? ''
      : `<rect x="0" y="0" width="${layout.width}" height="${layout.height}" fill="${bg}"/>`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}" shape-rendering="geometricPrecision" text-rendering="geometricPrecision">`,
    `<defs>${defs.join('')}</defs>`,
    bgRect,
    `<g class="mt-stages">${stageParts.join('')}</g>`,
    `<g class="mt-content">${bodyParts.join('')}</g>`,
    `</svg>`,
  ].join('\n');

  return {
    svg,
    layout,
    width: layout.width,
    height: layout.height,
  };
}
