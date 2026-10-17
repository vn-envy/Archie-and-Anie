import type {Architecture} from '../architecture/model.ts';
/** Drop every kit shape no node names (D18). Returns `a` itself when it has no `shapes` key; otherwise a copy, with
 *  `shapes` kept in its place in key order and holding only the specs some node.shape names, or with the key deleted
 *  when none is left: a version-1 architecture must never gain `shapes:{}`, which its strict schema refuses. */
export function pruneShapes<A extends Pick<Architecture,'nodes'|'shapes'>>(a:A):A{
 if(!Object.hasOwn(a,'shapes'))return a;
 const used=new Set<string>(a.nodes.flatMap(n=>typeof n.shape==='string'?[n.shape]:[]));
 const kept=Object.entries(a.shapes??{}).filter(([id])=>used.has(id));
 return Object.fromEntries(Object.entries(a).flatMap(([k,v])=>k!=='shapes'?[[k,v]]:kept.length?[[k,Object.fromEntries(kept)]]:[])) as A;
}
