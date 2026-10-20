import {nodeIcon,type IconId} from '../architecture/icon-catalog.ts';
import type {Architecture} from '../architecture/model.ts';
import type {CsId,IconArt} from '../shapes/types.ts';
/** Where library artwork comes from (D7). Sources form a chain: artFor asks each in order and the first that has
 *  the id answers. A source is added, never replaced, so the Worker's per-id loader can go first while the bundled
 *  copy (lib/art/default.ts, which every Node script, client page and SSR page gets through isometry-assets.ts)
 *  stays behind it. Only artFor reads artwork; nothing imports isometry-data.json or bundled.ts directly. */
export interface ArtSource{get(id:IconId):IconArt|undefined}
/** An id the Worker loads art for: a library icon (/art/<ART_VERSION>/<id>.json) or a kit shape (/kit/<id>.json, D8). */
export type ArtId=IconId|CsId;
const chain:ArtSource[]=[];
/** Adding the same source object twice is a no-op. */
export function addArtSource(s:ArtSource,at:'first'|'last'='last'):void{
 if(chain.includes(s))return;
 if(at==='first')chain.unshift(s);else chain.push(s);
}
export class ArtMissing extends Error{
 override name='ArtMissing';readonly id:IconId;
 constructor(id:IconId){super(`No artwork is loaded for icon ${String(id).slice(0,60)}.`);this.id=id;}
}
export function artFor(id:IconId):IconArt{
 for(const s of chain){const art=s.get(id);if(art)return art;}
 throw new ArtMissing(id);
}
export function mapSource(m:Map<IconId,IconArt>):ArtSource{return {get:id=>m.get(id)};}
/** The library icons a diagram draws, sorted and distinct: nodeIcon(n) of every node that is not drawn from one of
 *  the diagram's own kit shapes (D6 precedence: node.shape when a.shapes holds it, then node.icon, then node.kind). */
export function artIdsOf(a:Pick<Architecture,'nodes'|'shapes'>):IconId[]{
 const shapes=a.shapes;
 return [...new Set(a.nodes.filter(n=>!(n.shape&&shapes&&Object.hasOwn(shapes,n.shape))).map(nodeIcon))].sort();
}
