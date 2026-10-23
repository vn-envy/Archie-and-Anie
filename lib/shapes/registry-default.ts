import data from './registry-data.json';
import type {CsId,ShapeSpec} from './types.ts';
/** The whole registry for Node (D8): names, every spec (retired ones included) and the retired list, from
 *  registry-data.json as WS-C's build-shapes writes it, so scripts, tests and goldens hold every id, and check-ir's
 *  and check-explain's children can swap in a temporary registry-data.json. Every bundle (rsc, ssr, client) resolves
 *  this module to lib/shapes/registry-none.ts instead (build/art-env-plugin.ts), so registry-data.json never reaches a
 *  chunk: a bundle holds registry-ids.json and the six specs of registry-p2.json, and loads any other spec per id from
 *  /kit/<id>.json (the lesson branch imports registry-all.json lazily on its own). check-startup (j) proves it on the
 *  built files. Import it only from lib/shapes/registry.ts. */
export const NODE_REGISTRY:{names:Record<string,CsId>;specs:Record<string,ShapeSpec>;retired:CsId[]}|null=data as unknown as {names:Record<string,CsId>;specs:Record<string,ShapeSpec>;retired:CsId[]};
