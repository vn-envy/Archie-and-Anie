import type {Architecture} from './model.ts';
import {iconGroups,nodeIcon} from './icon-catalog.ts';
/** The software family, defined once. The renderer asks isSoftwareDiagram before it writes software vocabulary
 *  (subtitles, role tooltips); the IR resolver and honest rendering read the same sets, so they cannot drift apart.
 *  Moved verbatim from render.ts. The family is data about the drawing, never a feature switch. */
/** Icon groups that only software diagrams use. */
export const SOFTWARE_GROUPS=['architecture','frontend','ai','training','agentic','cognition'] as const;
const SOFTWARE=new Set<string>(SOFTWARE_GROUPS.flatMap(g=>iconGroups[g]));
/** Whether an icon belongs to a software group. `service` and `external` do: they sit in the architecture group. */
export const isSoftwareIcon=(id:string)=>SOFTWARE.has(id);
/** A label that names software (Orders service, Payments API). */
export const SOFTWARE_WORDS=/\b(micro)?services?\b|\b(apis?|servers?|backends?|endpoints?|apps?|sdks?|daemons?|lambdas?)\b/i;
/** A diagram with software in it. `service` is left out of the icon test because it is also the generic default; a
 *  label that names software counts too, since the importer gives those the generic icon. */
export function isSoftwareDiagram(a:Pick<Architecture,'nodes'>){
 return a.nodes.some(n=>{const k=nodeIcon(n);return k!=='service'&&SOFTWARE.has(k)||SOFTWARE_WORDS.test(n.label);});
}
