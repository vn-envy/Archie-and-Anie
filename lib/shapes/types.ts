/** Kit shapes: the types every P2 workstream shares (docs/strategy/p2-explain-foundation-plan.md, section 3.1).
 *  A shape is a ShapeSpec, stored as written and named by its content: `cs_` + 12 hex digits of
 *  sha256(canonicalJson(spec)) (lib/shapes/id.ts). Ids are computed at build and test time only, in Node. */

/** Every kit major that COMPILERS can still draw. Append-only: a stored spec names its own major and stays drawable.
 *  Major 1 draws the six P2 shapes only; major 2 (docs/strategy/p3-explain-anything-plan.md, D5 and D32) is every
 *  major-1 part kind with the kit-2 drawers, plus the figure and the recess. */
export const KIT_MAJORS=[1,2] as const;
export type KitMajor=(typeof KIT_MAJORS)[number];
/** The newest major; new specs are written with it. It is never an input to an id on its own. */
export const KIT_MAJOR:KitMajor=2;
export const CS_ID=/^cs_[0-9a-f]{12}$/;
export type CsId=`cs_${string}`;
export type Family='blue'|'violet'|'teal'|'amber';
export const ART_STATES=['light','dark','light-active','dark-active','mono-light','mono-dark'] as const;
export type ArtState=(typeof ART_STATES)[number];
/** The same shape as one state of an isometry-data.json entry: a still drawing and its looping SMIL twin. */
export type ArtEntry={clean:string;animated:string};
export type IconArt=Record<ArtState,ArtEntry>;
/** Narrowed by lib/shapes/spec.ts (WS-C). Everything outside `parts` is fixed now. No field has a default. */
export type ShapePart={p:string;id?:string;[k:string]:unknown};
export type ShapeSpec={
 /** The kit major this spec was authored for; hashed with the rest. */
 kit:KitMajor;
 label:string;family:Family;
 /** Value: a closed reason (gate G3). */
 accents?:Partial<Record<'hot'|'go'|'gold',string>>;
 parts:ShapePart[];
 motion?:{part:string;verb:string;amount?:number};
 /** Absent: the compiler for `kit` fits the drawing to 100. Never written in. */
 size?:number;
};
/** G0-G13 (G11 is P4's temporal replay) and M, the motif registry (docs/strategy/p3-explain-anything-plan.md, 3.10). */
export type ShapeIssue={gate:'G0'|'G1'|'G2'|'G3'|'G4'|'G5'|'G6'|'G7'|'G8'|'G9'|'G10'|'G12'|'G13'|'M';state?:ArtState;part?:string;message:string};
export class ShapeError extends Error{
 override name='ShapeError';readonly issues:ShapeIssue[];
 constructor(message:string,issues:ShapeIssue[]=[]){super(message);this.issues=issues;}
}
