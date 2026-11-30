export * from './themes.js';
export * from './types.js';
export * from './macros.js';
export * from './patch.js';

import { MACRO_CATALOG, PRIMITIVE_CATALOG } from './macros.js';
import { listThemes } from './themes.js';
import { DiagramDocumentSchema, type DiagramDocument } from './types.js';

export function parseDiagramDocument(input: unknown): DiagramDocument {
  return DiagramDocumentSchema.parse(input);
}

export function getComponentCatalog() {
  return {
    primitives: PRIMITIVE_CATALOG,
    macros: Object.values(MACRO_CATALOG),
    themes: listThemes(),
  };
}
