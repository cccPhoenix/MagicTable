import { Resvg } from '@resvg/resvg-js';
import type { DiagramDocument } from '@magictable/schema';
import { renderDiagramToSvg, type RenderSvgOptions } from './svg.js';
import type { LayoutResult } from './layout.js';

export interface RenderPngOptions extends RenderSvgOptions {
  /** Pixel scale factor (2 = crisp Retina/300dpi look, 1 = 1x) */
  scale?: number;
}

export interface RenderedPngResult {
  png: Buffer;
  svg: string;
  layout: LayoutResult;
  width: number;
  height: number;
  pixelWidth: number;
  pixelHeight: number;
}

/**
 * Renders a DiagramDocument headlessly to a high-DPI PNG buffer via Rust resvg.
 * Requires no headless browser and produces output pixel-identical to the SVG renderer.
 */
export function renderDiagramToPng(
  doc: DiagramDocument,
  opts: RenderPngOptions = {},
): RenderedPngResult {
  const scale = opts.scale ?? 2;
  const svgRes = renderDiagramToSvg(doc, opts);

  const resvg = new Resvg(svgRes.svg, {
    fitTo: {
      mode: 'zoom',
      value: scale,
    },
    font: {
      loadSystemFonts: true,
      defaultFontFamily: 'Menlo',
      monospaceFamily: 'Menlo',
      sansSerifFamily: 'Helvetica Neue',
    },
    background:
      opts.background === 'transparent' ? undefined : (opts.background ?? '#FFFFFF'),
  });

  const pngData = resvg.render();
  const pngBuffer = Buffer.from(pngData.asPng());

  return {
    png: pngBuffer,
    svg: svgRes.svg,
    layout: svgRes.layout,
    width: svgRes.width,
    height: svgRes.height,
    pixelWidth: pngData.width,
    pixelHeight: pngData.height,
  };
}
