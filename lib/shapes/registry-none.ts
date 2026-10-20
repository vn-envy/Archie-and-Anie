import type {CsId,ShapeSpec} from './types.ts';
/** What lib/shapes/registry-default.ts becomes in every bundle (build/art-env-plugin.ts, D8): no specs beyond the
 *  bundled six. Other specs come per id from /kit/<id>.json, or from the lesson branch's lazy registry-all chunk. */
export const REGISTRY_ALL:Readonly<Record<CsId,ShapeSpec>>|null=null;
