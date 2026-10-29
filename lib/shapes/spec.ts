import {z} from 'zod';
import {canonicalJson} from './id.ts';
import {KIT_MAJORS,ShapeError,type KitMajor,type ShapeIssue,type ShapeSpec} from './types.ts';
/** The ShapeSpec grammar for kit major 1 (docs/strategy/p2-explain-foundation-plan.md, WS-C step 2, and D5). A kit shape
 *  is a short list of parts in isometric world space (u, v, w; w is up), drawn in the order written, each later part
 *  over the earlier ones. The schema is strict, its vocabularies are closed, and nothing in it has a default: an absent
 *  optional field means "the compiler decides" and is never written in, so a parsed spec deep-equals what was written
 *  and its id (sha256 of canonicalJson(spec), as written) never depends on the compiler.
 *
 *  Parts (`p`), all in world units:
 *  - box      {at, size}                 a block from corner `at` (its least u, v and w) spanning `size`
 *  - cyl      {from, to, r}              a cylinder between two centres on one world axis (u, v or w)
 *  - extrude  {at, plane, profile, depth} a profile on a world plane through `at`, pushed `depth` along the plane's
 *                                        normal: uv is pushed up (+w), uw toward +v, vw toward +u
 *  - lathe    {at, profile:[r,h][]}      a body of revolution about the vertical line through `at`; heights rise
 *  - union    {of}                       2 to 4 boxes, cylinders or ellipsoids drawn as one silhouette (clouds, foliage)
 *  - tube     {path, gauge}              a rod along up to 8 points, a band 4, 6 or 8 units wide on screen
 *  - plate    {at, plane, profile, t}    a thin plate: a profile on a plane through `at`, `t` thick along its normal
 *  - convex   {at, radii}                an ellipsoid centred on `at`
 *  - ring     {at, axis, r}              a circle about an axis; on a cylinder of the same axis it is a band
 *  - glyph    {on, face, glyph, size?}   a closed-set mark drawn flat on a face of its host (size: its width; absent,
 *                                        0.6 of the face's smaller side)
 *  Every size, radius, thickness and depth is above 0, so no drawing has two spellings.
 *  Profiles (`shape`) sit in the plane's own (x, y), x along the plane's first axis: rect {w,h} and stadium {w,h} and
 *  cross {w,t} are centred on the origin; arch {w,h} stands on its base, centred, with corners rounded at w/4; leaf
 *  {w,h} runs from its base at the origin to its tip at (0, h); poly {pts} is 3 to 12 points. Any profile may take
 *  `turn`, a rotation about its origin within its plane (a leaf leaning out from its stem). A cross's arms are thinner
 *  than it is wide, and a poly encloses an area.
 *  Every part may carry `id`, `tone` (absent or `auto`: the compiler shades by surface direction, P1), `role` (solid,
 *  mark or detail; absent: solid for bodies, detail for tube and ring, mark for glyph) and `on`, the id of an earlier
 *  part it sits on or hangs from. A mark must name `on`. The motion moves its part and every part whose `on` chain
 *  reaches it; those parts follow it directly in `parts`.
 *
 *  Kit major 2 (docs/strategy/p3-explain-anything-plan.md, 3.10, D5 and D32) is every part above, read exactly as kit 1
 *  reads it, plus these optional fields and two kinds, so a kit-2 spec without them reads like kit 1:
 *  - lathe   corners?: int[]             hard knots (indices 1 to n - 2, rising): the profile is smooth between them
 *  - ring    band?: flush | collar       a band on its cylinder host (P12), with w? and lift? for a collar
 *  - tube    behind?: id                 an earlier part the tube's back chunk is drawn before (P13); its path
 *                                        never doubles straight back (G0)
 *  - figure  {pose, at?, face?, prop?}   a person standing or sitting at (u, v), facing left or right, with at most one
 *                                        prop from PROPS (P10); it takes `id` and `on`, and no tone or role
 *  - recess  {on, face, shape, at, size, depth}  a cut `depth` into a face of its host (P14): a box's top, left or
 *                                        right, or the face a plate, extrusion or cylinder turns to the eye; its
 *                                        opening a rect, stadium or arch profile `size` across, at `at` in the face's
 *                                        own axes (a glyph's) from its centre; a mark, painted straight after its host
 *  and `role: 'detail'` on a solid (G1 bounds it).
 *
 *  This module is G0 (grammar): the schema plus the cross-field rules below. The other gates, which need geometry or
 *  the compiled art, are in validate.ts. */

export const TONES=['face','mid','shade','mark','card','ink','white','hot','go','gold'] as const;
export type Tone=(typeof TONES)[number];
export const PLANES=['uv','uw','vw'] as const;
export type Plane=(typeof PLANES)[number];
export const AXES=['u','v','w'] as const;
export type Axis=(typeof AXES)[number];
export const FACES=['top','left','right'] as const;
export type Face=(typeof FACES)[number];
export const ROLES=['solid','mark','detail'] as const;
export type Role=(typeof ROLES)[number];
/** Closed for P2. */
export const GLYPHS=['cross','check','plus','minus','arrow','dot','bar'] as const;
export type Glyph=(typeof GLYPHS)[number];
/** They map onto the kit's dropIn, lift, press, blink, travel and scA (pulse and grow are both scales). */
export const VERBS=['drop_in','lift','press','blink','travel','pulse','grow'] as const;
export type Verb=(typeof VERBS)[number];
/** Why an accent colour is there. Each reason belongs to one accent: hot is red (blood, fire, an alarm, medicine), go is
 *  green (a leaf, a plant, a pass) and gold is money, and only money. */
export const ACCENT_REASONS={hot:['blood','fire','alarm','medical'],go:['leaf','plant','pass'],gold:['money']} as const;
export type Accent=keyof typeof ACCENT_REASONS;
export const GAUGES=[4,6,8] as const;
export const MAX_PARTS=12;
/** Kit 2. A figure's prop rests on one of its pose's three frames (D5): its hand, its head or its torso. */
export const PROPS=['medic_cross','toque','gown','briefcase','coin','sheet','gavel','headset','camera','hard_hat','mortarboard','ballot'] as const;
export type Prop=(typeof PROPS)[number];
export type PropFrame='hand'|'head'|'torso';
export const PROP_FRAME:Record<Prop,PropFrame>={medic_cross:'torso',toque:'head',gown:'torso',briefcase:'hand',coin:'hand',sheet:'hand',
 gavel:'hand',headset:'head',camera:'hand',hard_hat:'head',mortarboard:'head',ballot:'hand'};
export const POSES=['stand','sit'] as const;
export type Pose=(typeof POSES)[number];
export const BANDS=['flush','collar'] as const;
export const RECESS_SHAPES=['rect','stadium','arch'] as const;

const num=z.number().finite();
/** A size, radius, thickness or depth: above 0 (a negative size would be a second spelling of the same drawing). */
const pos=num.positive();
const v3=z.tuple([num,num,num]);
const size3=z.tuple([pos,pos,pos]);
const v2=z.tuple([num,num]);
const partId=z.string().regex(/^[a-z][a-z0-9_]{0,23}$/,'a part id is a lower-case word of up to 24 letters, digits or _');
const tone=z.enum(['auto',...TONES]);
const plane=z.enum(PLANES);
/** `turn` (degrees, a multiple of 5, counter-clockwise in the plane's own x and y) turns a profile about its origin. */
const turn=num.min(-180).max(180).refine(n=>Number.isInteger(n/5),'a turn is a multiple of 5 degrees').optional();
const profile=z.discriminatedUnion('shape',[
 z.object({shape:z.literal('rect'),w:pos,h:pos,turn}).strict(),
 z.object({shape:z.literal('stadium'),w:pos,h:pos,turn}).strict(),
 z.object({shape:z.literal('arch'),w:pos,h:pos,turn}).strict(),
 z.object({shape:z.literal('cross'),w:pos,t:pos,turn}).strict(),
 z.object({shape:z.literal('leaf'),w:pos,h:pos,turn}).strict(),
 z.object({shape:z.literal('poly'),pts:z.array(v2).min(3).max(12),turn}).strict(),
]);
export type Profile=z.infer<typeof profile>;
const common={id:partId.optional(),tone:tone.optional(),role:z.enum(ROLES).optional(),on:partId.optional()};
const boxBody={p:z.literal('box'),at:v3,size:size3};
const cylBody={p:z.literal('cyl'),from:v3,to:v3,r:pos};
const convexBody={p:z.literal('convex'),at:v3,radii:size3};
/** A union member: the body only. It takes the union's tone and is never named. */
const member=z.discriminatedUnion('p',[z.object(boxBody).strict(),z.object(cylBody).strict(),z.object(convexBody).strict()]);
const latheBody={p:z.literal('lathe'),at:v3,profile:z.array(v2).min(2).max(12)};
const tubeBody={p:z.literal('tube'),path:z.array(v3).min(2).max(8),gauge:z.union([z.literal(4),z.literal(6),z.literal(8)])};
const ringBody={p:z.literal('ring'),at:v3,axis:z.enum(AXES),r:pos};
const kinds={
 box:z.object({...boxBody,...common}).strict(),
 cyl:z.object({...cylBody,...common}).strict(),
 extrude:z.object({p:z.literal('extrude'),at:v3,plane,profile,depth:pos,...common}).strict(),
 union:z.object({p:z.literal('union'),of:z.array(member).min(2).max(4),...common}).strict(),
 plate:z.object({p:z.literal('plate'),at:v3,plane,profile,t:pos,...common}).strict(),
 convex:z.object({...convexBody,...common}).strict(),
 glyph:z.object({p:z.literal('glyph'),on:partId,face:z.enum(FACES),glyph:z.enum(GLYPHS),size:pos.optional(),
  id:common.id,tone:common.tone,role:common.role}).strict(),
};
/** Kit 1's parts, exactly as P2 shipped them. */
const part=z.discriminatedUnion('p',[kinds.box,kinds.cyl,kinds.extrude,z.object({...latheBody,...common}).strict(),kinds.union,
 z.object({...tubeBody,...common}).strict(),kinds.plate,kinds.convex,z.object({...ringBody,...common}).strict(),kinds.glyph]);
/** Kit 2's: kit 1's with their optional kit-2 fields, plus the figure and the recess. */
const part2=z.discriminatedUnion('p',[kinds.box,kinds.cyl,kinds.extrude,
 z.object({...latheBody,corners:z.array(z.number().int()).min(1).max(10).optional(),...common}).strict(),kinds.union,
 z.object({...tubeBody,behind:partId.optional(),...common}).strict(),kinds.plate,kinds.convex,
 z.object({...ringBody,band:z.enum(BANDS).optional(),w:pos.optional(),lift:pos.optional(),...common}).strict(),kinds.glyph,
 z.object({p:z.literal('figure'),pose:z.enum(POSES),at:v2.optional(),face:z.enum(['left','right']).optional(),prop:z.enum(PROPS).optional(),
  id:common.id,on:common.on}).strict(),
 z.object({p:z.literal('recess'),on:partId,face:z.enum(FACES),shape:z.enum(RECESS_SHAPES),at:v2,size:z.tuple([pos,pos]),depth:pos,id:common.id}).strict(),
]);
/** A part of either major: kit 2's union, which holds every kit-1 part. */
export type SpecPart=z.infer<typeof part2>;
export type PartKind=SpecPart['p'];
export type UnionMember=z.infer<typeof member>;
const reason=(a:Accent)=>z.enum(ACCENT_REASONS[a] as unknown as [string,...string[]]);
const kitMajor=z.custom<KitMajor>(v=>typeof v==='number'&&(KIT_MAJORS as readonly number[]).includes(v),{message:`kit is one of ${KIT_MAJORS.join(', ')}`});
const head={
 label:z.string().min(1).max(40).regex(/^[^\u0000-\u001f\u007f]*\S[^\u0000-\u001f\u007f]*$/,'a label is 1 to 40 printable characters'),
 family:z.enum(['blue','violet','teal','amber']),
 accents:z.object({hot:reason('hot').optional(),go:reason('go').optional(),gold:reason('gold').optional()}).strict().optional(),
 motion:z.object({part:partId,verb:z.enum(VERBS),amount:num.optional()}).strict().optional(),
 size:num.min(40).max(122).optional(),
};
const raw=z.object({kit:kitMajor,...head,parts:z.array(part).min(1).max(MAX_PARTS)}).strict();
const raw2=z.object({kit:z.literal(2),...head,parts:z.array(part2).min(1).max(MAX_PARTS)}).strict();
/** A parsed spec of either major. */
export type KitShapeSpec=Omit<z.infer<typeof raw2>,'kit'>&{kit:KitMajor};

/** The default role of each kind, and the roles it may be given. */
export const ROLE_OF:Record<PartKind,Role>={box:'solid',cyl:'solid',extrude:'solid',lathe:'solid',union:'solid',tube:'detail',plate:'solid',convex:'solid',ring:'detail',glyph:'mark',
 figure:'solid',recess:'mark'};
export const roleOf=(p:SpecPart):Role=>('role' in p?p.role:undefined)??ROLE_OF[p.p];
/** The faces each host kind has, for glyphs: a box has all three; a cylinder, plate or extrusion has its end. */
export const PLANE_FACE:Record<Plane,Face>={uv:'top',uw:'left',vw:'right'};
export const AXIS_FACE:Record<Axis,Face>={w:'top',v:'left',u:'right'};
export function facesOf(p:SpecPart):Face[]{
 if(p.p==='box')return [...FACES];
 if(p.p==='plate'||p.p==='extrude')return [PLANE_FACE[p.plane]];
 if(p.p==='cyl'){const a=cylAxis(p.from,p.to);return a?[AXIS_FACE[a]]:[];}
 return [];
}
/** The world axis a cylinder runs along, or null when its ends do not differ in exactly one coordinate. */
export function cylAxis(from:readonly number[],to:readonly number[]):Axis|null{
 const d=[0,1,2].filter(i=>from[i]!==to[i]);return d.length===1?AXES[d[0]]:null;
}
const RANGES:Record<Exclude<Verb,'blink'>,[number,number,string]>={drop_in:[1,60,'world units'],lift:[1,60,'world units'],press:[1,60,'world units'],
 travel:[1,60,'world units'],pulse:[2,30,'percent'],grow:[10,90,'percent of full size at the start']};

/** P12's collar width when a spec leaves it out (compile.ts draws it). */
export const COLLAR_W=3;
/** P14: the least rim a recess's opening keeps inside its face (world units; compile.ts holds it to the face's shape),
 *  the least floor it leaves inside its host, and the least gap between two recesses on one face. */
export const RECESS_RIM=1,RECESS_FLOOR=0.5;
/** How thick a host is behind one of its faces: what a recess on that face may cut into. */
function thicknessOf(p:SpecPart,face:Face):number|undefined{
 if(p.p==='box')return p.size[{top:2,left:1,right:0}[face]];
 if(p.p==='cyl'){const a=cylAxis(p.from,p.to);if(!a)return undefined;const k=AXES.indexOf(a);return Math.abs(p.to[k]-p.from[k]);}
 if(p.p==='plate')return p.t;
 if(p.p==='extrude')return p.depth;
 return undefined;
}
/** A recess's opening box in its face's own axes: [x0, y0, x1, y1] (an arch stands on its base at `at`). */
const openingBox=(p:Extract<SpecPart,{p:'recess'}>):[number,number,number,number]=>{const [x,y]=p.at,[w,h]=p.size;
 return p.shape==='arch'?[x-w/2,y,x+w/2,y+h]:[x-w/2,y-h/2,x+w/2,y+h/2];};
/** The cross-field rules of G0. */
function grammar(s:KitShapeSpec):ShapeIssue[]{
 const out:ShapeIssue[]=[],issue=(message:string,part?:string)=>out.push({gate:'G0',...(part?{part}:{}),message});
 const index=new Map<string,number>();
 kit2Whole(s,issue);
 s.parts.forEach((p,i)=>{
  const name=p.id??`#${i}`;
  if(roleOf(p)==='mark'&&p.on===undefined)issue('a mark names the part it sits on (on)',name);
  kit2(s,p,index,name,issue);
  /* the host is looked up before this part's own id is registered, so a part can never sit on itself */
  if(p.on!==undefined){
   const h=index.get(p.on);
   if(h===undefined)issue(p.on===p.id?'a part cannot sit on itself':`on names ${p.on}, which is not an earlier part`,name);
   else if(p.p==='glyph'&&!facesOf(s.parts[h]).includes(p.face))issue(`${p.on} has no ${p.face} face for a glyph`,name);
  }
  if(p.id!==undefined){if(index.has(p.id))issue(`part id ${p.id} is used twice`,p.id);else index.set(p.id,i);}
  if(p.p==='lathe'){
   if(p.profile.some(([r])=>r<0))issue('lathe radii are not negative',name);
   if(!p.profile.some(([r])=>r>0))issue('a lathe has a radius above 0 somewhere',name);
   if(p.profile.some(([,h],k)=>k>0&&h<=p.profile[k-1][1]))issue('lathe heights rise from the first point to the last',name);
  }
  if(p.p==='tube'&&p.path.some((q,k)=>k>0&&q.every((x,j)=>x===p.path[k-1][j])))issue('a tube does not repeat a point',name);
  if((p.p==='extrude'||p.p==='plate')&&p.profile.shape==='stadium'&&p.profile.w<p.profile.h)issue('a stadium is at least as wide as it is high',name);
  if((p.p==='extrude'||p.p==='plate')&&p.profile.shape==='cross'&&p.profile.t>=p.profile.w)issue('a cross\'s arms are thinner than it is wide',name);
  if((p.p==='extrude'||p.p==='plate')&&p.profile.shape==='poly'&&Math.abs(polyArea(p.profile.pts))<1e-9)issue('a poly profile encloses an area',name);
 });
 if(s.motion){
  const m=s.motion,at=index.get(m.part);
  if(at===undefined)issue(`the motion names ${m.part}, which is not a part`);
  else{
   if(m.verb==='blink'){if(m.amount!==undefined)issue('blink takes no amount');}
   else if(m.amount!==undefined){const [lo,hi,unit]=RANGES[m.verb];if(m.amount<lo||m.amount>hi)issue(`a ${m.verb} amount is ${lo} to ${hi} (${unit})`);}
   const moving=movingParts(s);
   const run=[...moving].sort((a,b)=>a-b);
   if(run.some((k,i)=>k!==at+i))issue(`the parts that move with ${m.part} follow it directly in parts`);
  }
 }
 return out;
}
/** G0's kit-2 rules, for the fields only a kit-2 spec can hold. `index` holds the ids of the parts before this one. */
function kit2(s:KitShapeSpec,p:SpecPart,index:Map<string,number>,name:string,issue:(message:string,part?:string)=>void){
 if(p.p==='lathe'&&p.corners){
  const n=p.profile.length;
  if(p.corners.some((k,j)=>k<1||k>n-2||(j>0&&k<=p.corners![j-1])))issue(`lathe corners are rising indices from 1 to ${n-2} (inner points of the profile)`,name);
 }
 if(p.p==='ring'){
  const h=p.on===undefined?undefined:index.get(p.on),host=h===undefined?undefined:s.parts[h];
  if(p.band!==undefined&&!(host?.p==='cyl'&&cylAxis(host.from,host.to)===p.axis))issue('a band sits on a cylinder of its own axis (on)',name);
  else if(p.band!==undefined&&host?.p==='cyl'){
   /* P12: one spelling per band: at the host's radius, centred on its axis, within its length (a collar wholly) */
   const k=AXES.indexOf(p.axis),lo=Math.min(host.from[k],host.to[k]),hi=Math.max(host.from[k],host.to[k]),half=p.band==='collar'?(p.w??COLLAR_W)/2:0;
   if(p.r!==host.r)issue(`a band's r is its host's radius (${host.r})`,name);
   if([0,1,2].some(i=>i!==k&&p.at[i]!==host.from[i]))issue('a band is centred on its host\'s axis',name);
   if(p.at[k]-half<lo||p.at[k]+half>hi)issue(`a band lies within its host's length (${lo} to ${hi} along ${p.axis})`,name);
  }
  if((p.w!==undefined||p.lift!==undefined)&&p.band!=='collar')issue('w and lift belong to a collar band',name);
 }
 if(p.p==='tube'&&p.behind!==undefined&&!index.has(p.behind))issue(`behind names ${p.behind}, which is not an earlier part`,name);
 /* a path that doubles straight back has no bend to round (P13's fillet needs a turn under a half turn): the leg in
    and the leg out point exactly opposite ways (their cross product is 0 and their dot product below 0). Kit 2 only:
    kit 1's grammar is frozen, and its P6 draws such a path */
 if(p.p==='tube'&&s.kit===2)for(let k=1;k<p.path.length-1;k++){
  const a=[0,1,2].map(i=>p.path[k][i]-p.path[k-1][i]),b=[0,1,2].map(i=>p.path[k+1][i]-p.path[k][i]);
  const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  if(cross.every(x=>x===0)&&a[0]*b[0]+a[1]*b[1]+a[2]*b[2]<0)issue(`the tube's path doubles straight back at point ${k} (${p.path[k].join(', ')}): a tube turns less than a half turn at each point`,name);
 }
}
/** G0's kit-2 rules over the whole spec: collars on one host do not overlap, a collar moves only with its host (the
 *  host draws it), a tube drawn behind a part moves with it or stays with it (its back chunk is painted in that
 *  part's place), and a recess's rules (recessRules). */
function kit2Whole(s:KitShapeSpec,issue:(message:string,part?:string)=>void){
 const moving=movingParts(s),ids=new Map<string,number>();s.parts.forEach((p,i)=>{if(p.id!==undefined&&!ids.has(p.id))ids.set(p.id,i);});
 const spans=new Map<string,[number,number,string][]>();
 s.parts.forEach((p,i)=>{
  const name=p.id??`#${i}`;
  if(p.p==='tube'&&p.behind!==undefined){const x=ids.get(p.behind);if(x!==undefined&&x<i&&moving.has(x)!==moving.has(i))issue(`a tube and the part it is drawn behind (${p.behind}) both move or both stay`,name);}
  /* its host draws a collar, so it moves only with its host */
  if(p.p==='ring'&&p.band==='collar'&&p.on!==undefined){const h=ids.get(p.on);if(h!==undefined&&moving.has(i)&&!moving.has(h))issue(`a collar moves only with its host (${p.on}), which draws it`,name);}
  if(p.p==='ring'&&p.band==='collar'&&p.on!==undefined){const k=AXES.indexOf(p.axis),w=(p.w??COLLAR_W)/2,list=spans.get(p.on)??[];
   for(const [a,b,other] of list)if(p.at[k]-w<b&&p.at[k]+w>a)issue(`collars ${other} and ${name} overlap on ${p.on}`,name);
   list.push([p.at[k]-w,p.at[k]+w,name]);spans.set(p.on,list);}
  if(p.p==='recess')recessRules(s,p,i,ids,moving,issue);
 });
}
/** G0 for a recess (P14). It is cut into a face its host has, no deeper than leaves a floor of RECESS_FLOOR; it is
 *  painted straight after its host, or after its host's other glyphs and recesses, so no part between them can be
 *  painted over by it; it moves only with its host; two recesses on one face keep RECESS_RIM apart; and it does not
 *  share a face with a glyph (one would be drawn over the other's hole). A stadium is at least as wide as it is high,
 *  as a stadium profile is. */
function recessRules(s:KitShapeSpec,p:Extract<SpecPart,{p:'recess'}>,i:number,ids:Map<string,number>,moving:Set<number>,issue:(message:string,part?:string)=>void){
 const name=p.id??`#${i}`,h=ids.get(p.on),host=h===undefined||h>=i?undefined:s.parts[h];
 if(p.shape==='stadium'&&p.size[0]<p.size[1])issue('a stadium is at least as wide as it is high',name);
 if(!host||h===undefined)return;
 if(!facesOf(host).includes(p.face)){issue(`${p.on} has no ${p.face} face for a recess`,name);return;}
 const thick=thicknessOf(host,p.face);
 if(thick!==undefined&&p.depth>thick-RECESS_FLOOR+1e-9)issue(`a recess is at most ${thick-RECESS_FLOOR} deep on ${p.on}'s ${p.face} face, which is ${thick} thick, so ${RECESS_FLOOR} of floor stays`,name);
 for(let k=h+1;k<i;k++){const q=s.parts[k];if(!((q.p==='glyph'||q.p==='recess')&&q.on===p.on)){issue(`a recess is painted straight after its host (${p.on}), or after its host's other glyphs and recesses, not after ${q.id??`#${k}`}`,name);break;}}
 if(moving.has(h)!==moving.has(i))issue(`a recess moves only with its host (${p.on})`,name);
 const mine=openingBox(p);
 s.parts.forEach((q,k)=>{
  if(k===i||q.on!==p.on)return;
  if(q.p==='glyph'&&q.face===p.face)issue(`a glyph and a recess do not share ${p.on}'s ${p.face} face`,name);
  if(q.p==='recess'&&k<i&&q.face===p.face){const o=openingBox(q),gap=Math.max(o[0]-mine[2],mine[0]-o[2],o[1]-mine[3],mine[1]-o[3]);
   if(gap<RECESS_RIM-1e-9)issue(`recesses ${q.id??`#${k}`} and ${name} on ${p.on}'s ${p.face} face keep ${RECESS_RIM} apart`,name);}
 });
}
const polyArea=(pts:readonly (readonly number[])[])=>{let a=0;for(let i=0;i<pts.length;i++){const q=pts[(i+1)%pts.length];a+=pts[i][0]*q[1]-q[0]*pts[i][1];}return a/2;};
/** Indices of the motion part and every part whose `on` chain reaches it. */
export function movingParts(s:Pick<KitShapeSpec,'parts'|'motion'>):Set<number>{
 const out=new Set<number>();if(!s.motion)return out;
 const idx=new Map<string,number>();s.parts.forEach((p,i)=>{if(p.id!==undefined&&!idx.has(p.id))idx.set(p.id,i);});
 const root=idx.get(s.motion.part);if(root===undefined)return out;
 out.add(root);
 for(let i=0;i<s.parts.length;i++){
  const seen=new Set<number>();let k:number|undefined=i;
  while(k!==undefined&&!seen.has(k)){if(out.has(k)){out.add(i);break;}seen.add(k);const on:string|undefined=s.parts[k].on;k=on===undefined?undefined:idx.get(on);}
 }
 return out;
}

/** The strict schema of either major (dispatched on `kit`), cross-field rules included. */
export const shapeSpecSchema:z.ZodType<ShapeSpec>=z.unknown().superRefine((v,ctx)=>{for(const i of grammarIssues(v).issues)ctx.addIssue({code:z.ZodIssueCode.custom,message:i.message,path:i.part?['parts',i.part]:[]});}) as unknown as z.ZodType<ShapeSpec>;

/** G0 for any value: the issues, or [] with the parsed spec. The value must be plain JSON first (canonicalJson). It
 *  dispatches on `kit`: 2 reads the kit-2 grammar, anything else kit 1's exactly. */
export function grammarIssues(v:unknown):{spec?:KitShapeSpec;issues:ShapeIssue[]}{
 try{canonicalJson(v);}catch(e){return {issues:[{gate:'G0',message:(e as Error).message}]};}
 const r=((v as {kit?:unknown}|null)?.kit===2?raw2:raw).safeParse(v);
 if(!r.success)return {issues:r.error.issues.map(i=>({gate:'G0' as const,...(i.path.length?{part:i.path.join('.')}:{}),message:i.message}))};
 const s=r.data as KitShapeSpec,issues=grammar(s);
 return issues.length?{issues}:{spec:s,issues:[]};
}
/** Returns a value deep-equal to `v`, or throws ShapeError with the G0 issues. */
export function parseShapeSpec(v:unknown):ShapeSpec{
 const {spec,issues}=grammarIssues(v);
 if(!spec)throw new ShapeError(`Not a kit shape: ${issues.map(i=>i.message).join('; ')}`,issues);
 return spec as ShapeSpec;
}
