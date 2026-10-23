import {nodeIcon,type IconId} from '../architecture/icon-catalog.ts';
import type {Architecture} from '../architecture/model.ts';
import {CS_ID,type CsId,type IconArt} from '../shapes/types.ts';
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
/** The art a diagram draws, sorted and distinct (D6 precedence: node.shape when a.shapes holds it, then node.icon,
 *  then node.kind): the cs_ id of every node drawn from one of the diagram's own kit shapes, and nodeIcon(n) of every
 *  other node. The Worker loads the ones it lacks before a draw (lib/art/worker.ts). */
export function artIdsOf(a:Pick<Architecture,'nodes'|'shapes'>):ArtId[]{
 const shapes=a.shapes;
 return [...new Set(a.nodes.map(n=>n.shape&&CS_ID.test(n.shape)&&shapes&&Object.hasOwn(shapes,n.shape)?n.shape as CsId:nodeIcon(n)))].sort() as ArtId[];
}
