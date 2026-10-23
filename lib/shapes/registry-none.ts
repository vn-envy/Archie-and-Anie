import type {CsId,ShapeSpec} from './types.ts';
/** What lib/shapes/registry-default.ts becomes in every bundle (build/art-env-plugin.ts, D8): no registry beyond
 *  registry-ids.json and the six P2 specs. Other specs come per id from /kit/<id>.json, or from the lesson branch's
 *  lazy registry-all chunk. */
export const NODE_REGISTRY:{names:Record<string,CsId>;specs:Record<string,ShapeSpec>;retired:CsId[]}|null=null;
