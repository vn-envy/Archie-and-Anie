import {z} from 'zod';
import {iconIds,type IconId} from '../architecture/icon-catalog.ts';
import {KINDS,type Kind} from '../architecture/model.ts';
import {DOMAINS,type Domain} from '../ir/resolve-icon.ts';
import {POSES,PROPS,type Pose,type Prop} from './spec.ts';
/** A kit shape's sidecar, assets/shapes/<name>.meta.json (docs/strategy/p3-explain-anything-plan.md, 3.10). It sits
 *  outside the spec, so it never changes a cs_ id. build-shapes copies the resolver's fields of every approved, active
 *  shape into lib/shapes/shape-index.json; `mark` and `motif` stay in the sidecar. The text is written from the object,
 *  the spec list and the dev cases only, never from a held-out case (plan section 0). Build and test time only.
 *  - name, object        the registry name, and the thing drawn, in a few plain words
 *  - useWhen, distinguish when to pick it, and how it differs from its nearest neighbours
 *  - domains             the profile-2 domains it is indexed under (the ALLOWED filter, 3.12)
 *  - roles, person       a person shape's role words (the PERSON2 rows, 3.12), and its pose and prop
 *  - fallbackIcon, kind  the library icon drawn wherever the shape cannot be, and the component kind
 *  - mark, motif         its one mark, and a reserved motif it legitimately carries (motifs.json, e.g. coin)
 *  - requires            a profile-2 REQUIRES2 regexp source the resolver applies to it */

/** A role word: lower case, letters and spaces (a nurse, a line cook). */
export type PersonRole=string;
export type ShapeMeta={name:string;object:string;useWhen:string;distinguish:string;
 domains:Domain[];roles?:PersonRole[];person?:{role:string;pose:Pose;prop?:Prop};
 fallbackIcon:IconId;kind:Kind;mark?:string;motif?:string;requires?:string};

const word=z.string().regex(/^[a-z][a-z0-9_]{0,39}$/,'a lower-case word of up to 40 letters, digits or _');
const text=(max:number)=>z.string().min(1).max(max).regex(/^[^\u0000-\u001f\u007f]*\S[^\u0000-\u001f\u007f]*$/,'printable text');
const role=z.string().regex(/^[a-z]+(?: [a-z]+)*$/,'a role word: lower-case letters and spaces');
const source=z.string().min(1).max(200).refine(v=>{try{new RegExp(v);return true;}catch{return false;}},'a regexp source');
export const shapeMetaSchema=z.object({
 name:word,object:text(80),useWhen:text(240),distinguish:text(240),
 domains:z.array(z.enum(DOMAINS)).min(1).refine(d=>new Set(d).size===d.length,'each domain once'),
 roles:z.array(role).min(1).refine(r=>new Set(r).size===r.length,'each role once').optional(),
 person:z.object({role,pose:z.enum(POSES),prop:z.enum(PROPS).optional()}).strict().optional(),
 fallbackIcon:z.string().refine(v=>(iconIds as readonly string[]).includes(v),'a library icon id'),kind:z.enum(KINDS),
 mark:text(80).optional(),motif:word.optional(),requires:source.optional(),
}).strict().refine(m=>m.roles===undefined||m.person!==undefined,'role words belong to a person shape');

/** The sidecar, or a list of what is wrong with it. */
export function parseShapeMeta(v:unknown):{meta?:ShapeMeta;issues:string[]}{
 const r=shapeMetaSchema.safeParse(v);
 return r.success?{meta:r.data as ShapeMeta,issues:[]}:{issues:r.error.issues.map(i=>`${i.path.join('.')||'sidecar'}: ${i.message}`)};
}
