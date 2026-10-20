import data from './registry-all.json';
import type {CsId,ShapeSpec} from './types.ts';
/** Every registry spec, retired ones included, for Node (D8): specFor answers from it after the bundled six and the
 *  loaded specs. Every bundle (rsc, ssr, client) resolves this module to lib/shapes/registry-none.ts instead
 *  (build/art-env-plugin.ts); the lesson branch imports registry-all.json lazily on its own. Import it only from
 *  lib/shapes/registry.ts. */
export const REGISTRY_ALL:Readonly<Record<CsId,ShapeSpec>>|null=(data as unknown as {specs:Record<CsId,ShapeSpec>}).specs;
