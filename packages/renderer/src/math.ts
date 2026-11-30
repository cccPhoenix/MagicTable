import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);

const texInput = new TeX({ packages: AllPackages });
const svgOutput = new SVG({ fontCache: 'none' });
const mathDocument = mathjax.document('', {
  InputJax: texInput,
  OutputJax: svgOutput,
});

export interface RenderedMathSvg {
  innerSvg: string;
  viewBox: [number, number, number, number];
  widthEx: number;
  heightEx: number;
  verticalAlignEx: number;
}

const mathCache = new Map<string, RenderedMathSvg | null>();

function parseEx(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const m = raw.match(/(-?\d+(?:\.\d+)?)ex/);
  return m ? parseFloat(m[1]) : fallback;
}

/**
 * Converts a LaTeX expression (without surrounding $ delimiters) into pure self-contained
 * SVG paths using MathJax. Cached for repeated renders.
 */
export function renderLatexToSvg(tex: string): RenderedMathSvg | null {
  const key = tex.trim();
  if (!key) return null;
  if (mathCache.has(key)) {
    return mathCache.get(key) ?? null;
  }

  try {
    const node = mathDocument.convert(key, { display: false });
    const html = adaptor.outerHTML(node);
    const svgMatch = html.match(/<svg([^>]*)>([\s\S]*?)<\/svg>/);
    if (!svgMatch) {
      mathCache.set(key, null);
      return null;
    }
    const attrs = svgMatch[1];
    const innerSvg = svgMatch[2];

    const vbMatch = attrs.match(/viewBox="([^"]+)"/);
    const vbNums = vbMatch
      ? vbMatch[1].trim().split(/\s+/).map(Number)
      : [0, -700, 1000, 1000];
    const viewBox: [number, number, number, number] = [
      vbNums[0] ?? 0,
      vbNums[1] ?? -700,
      vbNums[2] ?? 1000,
      vbNums[3] ?? 1000,
    ];

    const widthMatch = attrs.match(/width="([^"]+)"/);
    const heightMatch = attrs.match(/height="([^"]+)"/);
    const styleMatch = attrs.match(/vertical-align:\s*([^;"]+)/);

    const result: RenderedMathSvg = {
      innerSvg,
      viewBox,
      widthEx: parseEx(widthMatch?.[1], 2),
      heightEx: parseEx(heightMatch?.[1], 1.6),
      verticalAlignEx: parseEx(styleMatch?.[1], -0.2),
    };
    mathCache.set(key, result);
    return result;
  } catch {
    mathCache.set(key, null);
    return null;
  }
}

export type RichTextSegment =
  | { kind: 'text'; text: string }
  | { kind: 'math'; tex: string; rendered: RenderedMathSvg };

/**
 * Splits a string containing inline `$...$` LaTeX segments into plain text and math segments.
 */
export function parseRichText(input: string): RichTextSegment[] {
  const segments: RichTextSegment[] = [];
  const regex = /\$([^$]+)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', text: input.slice(lastIndex, match.index) });
    }
    const tex = match[1];
    const rendered = renderLatexToSvg(tex);
    if (rendered) {
      segments.push({ kind: 'math', tex, rendered });
    } else {
      segments.push({ kind: 'text', text: tex });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: 'text', text: input.slice(lastIndex) });
  }

  return segments;
}

export function estimatePlainTextWidth(
  text: string,
  fontSize: number,
  isMono = true,
): number {
  let width = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x2e80 && code <= 0x9fff) {
      // CJK wide glyph
      width += fontSize * 1.04;
    } else if (isMono) {
      width += fontSize * 0.625;
    } else if ('ilIjtfr1.,:;\'|! '.includes(ch)) {
      width += fontSize * 0.36;
    } else if ('mwMW@%'.includes(ch)) {
      width += fontSize * 0.86;
    } else {
      width += fontSize * 0.58;
    }
  }
  return width;
}

export function measureRichTextWidth(
  input: string,
  fontSize: number,
  isMono = true,
): number {
  const segments = parseRichText(input);
  const exPx = fontSize * 0.48;
  let total = 0;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.kind === 'text') {
      total += estimatePlainTextWidth(seg.text, fontSize, isMono);
    } else {
      const prevIsText = i > 0 && segments[i - 1].kind === 'text';
      const nextIsText = i < segments.length - 1 && segments[i + 1].kind === 'text';
      const padL = prevIsText ? 4 : 0;
      const padR = nextIsText ? 4 : 0;
      total += seg.rendered.widthEx * exPx + padL + padR;
    }
  }
  return total;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface RenderRichTextOptions {
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  isMono?: boolean;
  fill: string;
  fontWeight?: string | number;
  align?: 'left' | 'center' | 'right';
}

/**
 * Renders a single line of text (with optional inline $LaTeX$ math) as pure SVG
 * elements aligned vertically around baseline `y`.
 */
export function renderRichTextSvg(
  input: string,
  opts: RenderRichTextOptions,
): string {
  const segments = parseRichText(input);
  const isMono = opts.isMono ?? true;
  const align = opts.align ?? 'center';
  const weightAttr = opts.fontWeight ? ` font-weight="${opts.fontWeight}"` : '';

  // Fast path: pure text without math
  if (segments.length === 1 && segments[0].kind === 'text') {
    const anchor =
      align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
    return `<text x="${opts.x.toFixed(1)}" y="${opts.y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="central" font-family="${escapeXml(opts.fontFamily)}" font-size="${opts.fontSize}"${weightAttr} fill="${opts.fill}">${escapeXml(segments[0].text)}</text>`;
  }

  const exPx = opts.fontSize * 0.48;
  const totalWidth = measureRichTextWidth(input, opts.fontSize, isMono);
  let cursorX =
    align === 'left'
      ? opts.x
      : align === 'right'
        ? opts.x - totalWidth
        : opts.x - totalWidth / 2;

  const parts: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.kind === 'text') {
      const leadSpaces = seg.text.match(/^\s+/)?.[0] ?? '';
      const trailSpaces = seg.text.match(/\s+$/)?.[0] ?? '';
      const trimmed = seg.text.trim();
      const leadW = estimatePlainTextWidth(leadSpaces, opts.fontSize, isMono);
      const coreW = estimatePlainTextWidth(trimmed, opts.fontSize, isMono);
      const trailW = estimatePlainTextWidth(trailSpaces, opts.fontSize, isMono);

      cursorX += leadW;
      if (trimmed.length > 0) {
        parts.push(
          `<text x="${cursorX.toFixed(1)}" y="${opts.y.toFixed(1)}" text-anchor="start" dominant-baseline="central" font-family="${escapeXml(opts.fontFamily)}" font-size="${opts.fontSize}"${weightAttr} fill="${opts.fill}">${escapeXml(trimmed)}</text>`,
        );
      }
      cursorX += coreW + trailW;
    } else {
      const prevIsText = i > 0 && segments[i - 1].kind === 'text';
      const nextIsText = i < segments.length - 1 && segments[i + 1].kind === 'text';
      const padL = prevIsText ? 4 : 0;
      const padR = nextIsText ? 4 : 0;
      const m = seg.rendered;
      const w = m.widthEx * exPx;
      const h = m.heightEx * exPx;
      const [vbX, vbY, vbW, vbH] = m.viewBox;
      const scaleX = vbW > 0 ? w / vbW : 0.01;
      const scaleY = vbH > 0 ? h / vbH : 0.01;
      // Align math vertical center smoothly with text central baseline
      const topY = opts.y - h / 2 - m.verticalAlignEx * exPx * 0.2;
      const tx = cursorX + padL - vbX * scaleX;
      const ty = topY - vbY * scaleY;
      parts.push(
        `<g fill="${opts.fill}" stroke="none" transform="translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${scaleX.toFixed(5)},${scaleY.toFixed(5)})">${m.innerSvg}</g>`,
      );
      cursorX += padL + w + padR;
    }
  }

  return `<g>${parts.join('')}</g>`;
}
