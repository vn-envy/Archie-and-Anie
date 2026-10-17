import type {IconId} from './icon-catalog.ts';
/** How a node's icon was chosen, kept for the editor (status chips and the shortlist). Named `rep` so it never
 *  collides with IrConcept.status, which is a claim status. It is never rendered, publicProject drops it, and it is
 *  not written to IR text. */
export type IconStatus='exact'|'needs-review'|'generic';     // the same union as IconStatus in lib/ir/resolve-icon.ts
/** `candidates`: at most 4 icon ids, in resolver order. `domain`: the resolver's domain, or null when unknown. */
export type IconRep={status:IconStatus;candidates:IconId[];domain:string|null};
